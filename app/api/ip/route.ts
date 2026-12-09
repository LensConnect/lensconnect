
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/app/src";
import { users } from "@/app/src/db/schema";
import { verifyToken } from "@/lib/auth";


export interface FlatLocationData {
  ip: string;
  countryCode: string | null;
  country: string | null;
  city: string | null;
  region: string | null;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  isVpnOrProxy: boolean;
}


function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

const pendingLookups = new Map<string, Promise<FlatLocationData>>();

async function lookupAndStore(userId: number, clientIp: string): Promise<FlatLocationData> {
  const apiKey = process.env.REST_COUNTRIES_KEY;
  if (!apiKey) {
    throw new Error("IP location service is not configured");
  }

  const response = await fetch(`https://api.restcountries.com/ip/v1/${encodeURIComponent(clientIp)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`IP location provider returned status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !isRecord(payload.data) || !Array.isArray(payload.data.objects)) {
    throw new TypeError("IP location provider returned an invalid response");
  }

  const rawData = payload.data.objects.find(isRecord);
  if (!rawData) {
    throw new Error("No location data found for IP");
  }

  const location = isRecord(rawData.location) ? rawData.location : {};
  const country = isRecord(location.country) ? location.country : {};
  const countryCodes = isRecord(country.codes) ? country.codes : {};
  const city = isRecord(location.city) ? location.city : {};
  const subdivision = isRecord(location.subdivision) ? location.subdivision : {};
  const coordinates = isRecord(location.coordinates) ? location.coordinates : {};
  const timezone = isRecord(rawData.timezone) ? rawData.timezone : {};
  const security = isRecord(rawData.security) ? rawData.security : {};
  const rawCountryCode = stringOrNull(countryCodes.alpha_2);

  const locationData: FlatLocationData = {
    ip: stringOrNull(rawData.ip) ?? clientIp,
    countryCode: rawCountryCode && /^[A-Za-z]{2}$/.test(rawCountryCode)
      ? rawCountryCode.toUpperCase()
      : null,
    country: stringOrNull(country.name),
    city: stringOrNull(city.name),
    region: stringOrNull(subdivision.name),
    timezone: stringOrNull(timezone.id),
    latitude: numberOrNull(coordinates.lat),
    longitude: numberOrNull(coordinates.lng),
    isVpnOrProxy: Boolean(security.vpn || security.proxy || security.tor),
  };

  await db.update(users).set({
    lastIp: clientIp,
    ipCountryCode: locationData.countryCode,
    ipCountry: locationData.country,
    ipCity: locationData.city,
    ipRegion: locationData.region,
    ipTimezone: locationData.timezone,
    ipLatitude: locationData.latitude,
    ipLongitude: locationData.longitude,
    ipIsVpnOrProxy: locationData.isVpnOrProxy,
    ipLocationUpdatedAt: new Date(),
  }).where(eq(users.id, userId));

  return locationData;
}

async function getLocation(userId: number, clientIp: string): Promise<FlatLocationData> {
  const key = `${userId}:${clientIp}`;
  let lookup = pendingLookups.get(key);
  if (!lookup) {
    lookup = lookupAndStore(userId, clientIp);
    pendingLookups.set(key, lookup);
  }

  try {
    return await lookup;
  } finally {
    if (pendingLookups.get(key) === lookup) {
      pendingLookups.delete(key);
    }
  }
}

export async function POST(req: NextRequest) {
  const token = (await cookies()).get("session")?.value;
  const session = token ? await verifyToken(token) : null;
  const userId = Number(session?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const requestedUserId = req.nextUrl.searchParams.get("userId");
  if (requestedUserId && Number(requestedUserId) !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const [user] = await db.select({
      id: users.id,
      lastIp: users.lastIp,
      ipCountryCode: users.ipCountryCode,
      ipCountry: users.ipCountry,
      ipCity: users.ipCity,
      ipRegion: users.ipRegion,
      ipTimezone: users.ipTimezone,
      ipLatitude: users.ipLatitude,
      ipLongitude: users.ipLongitude,
      ipIsVpnOrProxy: users.ipIsVpnOrProxy,
      ipLocationUpdatedAt: users.ipLocationUpdatedAt,
    }).from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
  
    const forwardedIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientIp = forwardedIp || req.headers.get("x-real-ip")?.trim() ||
      (process.env.NODE_ENV === "development" ? "102.89.23.10" : null);
    if (!clientIp) {
      return NextResponse.json({ error: "Unable to determine client IP" }, { status: 400 });
    }

    if (user.lastIp === clientIp && user.ipLocationUpdatedAt) {
      return NextResponse.json({
        ip: user.lastIp,
        countryCode: user.ipCountryCode?.trim() || null,
        country: user.ipCountry,
        city: user.ipCity,
        region: user.ipRegion,
        timezone: user.ipTimezone,
        latitude: user.ipLatitude,
        longitude: user.ipLongitude,
        isVpnOrProxy: user.ipIsVpnOrProxy,
      } satisfies FlatLocationData, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    const locationData = await getLocation(userId, clientIp);
    return NextResponse.json(locationData, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Failed to resolve IP location", error);
    return NextResponse.json(
      { error: "Failed to fetch IP address information" },
      { status: 502 },
    );
  }
}
