import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/app/src";
import { photographerLocations, photographer_profiles } from "@/app/src/db/schema";
import { verifyToken, type SessionPayload } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const rawProfileId = new URL(req.url).searchParams.get("photographerId");
  const profileId = Number(rawProfileId);
  if (!rawProfileId || !Number.isSafeInteger(profileId) || profileId <= 0) {
    return NextResponse.json({ error: "A valid photographer id is required" }, { status: 400 });
  }

  try {
    const locations = await db
      .select({
        id: photographerLocations.id,
        city: photographerLocations.city,
        region: photographerLocations.region,
        timezone: photographerLocations.timezone,
      })
      .from(photographerLocations)
      .where(eq(photographerLocations.photographerId, profileId))
      .orderBy(photographerLocations.city);

    return NextResponse.json(locations.map((location) => ({ ...location, id: String(location.id) })));
  } catch (error) {
    console.error("Failed to fetch photographer service locations:", error);
    return NextResponse.json({ error: "Failed to fetch service locations" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = (await cookies()).get("session")?.value;
  const user: SessionPayload | null = token ? await verifyToken(token) : null;
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await req.json();
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid service location" }, { status: 400 });
  }

  const { city, region, timezone, countryCode } = body as Record<string, unknown>;
  if (
    typeof city !== "string" ||
    !city.trim() ||
    typeof timezone !== "string" ||
    !timezone.trim() ||
    (countryCode !== undefined &&
      countryCode !== null &&
      (typeof countryCode !== "string" || !/^[A-Za-z]{2}$/.test(countryCode)))
  ) {
    return NextResponse.json({ error: "City and a valid IANA timezone are required" }, { status: 400 });
  }

  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone }).format();
  } catch {
    return NextResponse.json({ error: "Timezone must be a valid IANA timezone" }, { status: 400 });
  }

  const userId = Number(user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  try {
    const [profile] = await db
      .select({ id: photographer_profiles.id })
      .from(photographer_profiles)
      .where(eq(photographer_profiles.userId, userId))
      .limit(1);

    if (!profile) {
      return NextResponse.json({ error: "Photographer profile not found" }, { status: 404 });
    }

    const [location] = await db
      .insert(photographerLocations)
      .values({
        photographerId: profile.id,
        city: city.trim(),
        region: typeof region === "string" && region.trim() ? region.trim() : null,
        countryCode: typeof countryCode === "string" ? countryCode.toUpperCase() : null,
        timezone: timezone.trim(),
      })
      .returning({
        id: photographerLocations.id,
        city: photographerLocations.city,
        region: photographerLocations.region,
        timezone: photographerLocations.timezone,
      });

    return NextResponse.json({ ...location, id: String(location.id) }, { status: 201 });
  } catch (error) {
    console.error("Failed to create photographer service location:", error);
    return NextResponse.json({ error: "Failed to create service location" }, { status: 500 });
  }
}
