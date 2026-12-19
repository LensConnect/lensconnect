import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/app/src";
import { booking, photographerLocations, photographer_profiles } from "@/app/src/db/schema";
import { verifyToken, type SessionPayload } from "@/lib/auth";

const maximumMinorAmount = BigInt("9223372036854775807");

function localAppointmentToUtc(date: string, time: string, timezone: string): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!dateMatch || !timeMatch) return null;

  const [, yearText, monthText, dayText] = dateMatch;
  const [, hourText, minuteText] = timeMatch;
  const parts = [yearText, monthText, dayText, hourText, minuteText].map(Number);
  const [year, month, day, hour, minute] = parts;
  const wallTime = Date.UTC(year, month - 1, day, hour, minute);
  const dateCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    dateCheck.getUTCFullYear() !== year ||
    dateCheck.getUTCMonth() !== month - 1 ||
    dateCheck.getUTCDate() !== day
  ) {
    return null;
  }

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    return null;
  }

  const candidates = new Set<number>();
  const offsets = new Set<number>();
  for (const hours of [-36, -24, -12, 0, 12, 24, 36]) {
    const sample = wallTime + hours * 60 * 60 * 1000;
    const localParts = formatter.formatToParts(new Date(sample));
    const values = Object.fromEntries(localParts.map(({ type, value }) => [type, value]));
    const localAsUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );
    offsets.add(localAsUtc - sample);
  }

  for (const offset of offsets) {
    const candidate = wallTime - offset;
    const candidateParts = Object.fromEntries(
      formatter.formatToParts(new Date(candidate)).map(({ type, value }) => [type, value]),
    );
    if (
      Number(candidateParts.year) === year &&
      Number(candidateParts.month) === month &&
      Number(candidateParts.day) === day &&
      Number(candidateParts.hour) === hour &&
      Number(candidateParts.minute) === minute
    ) {
      candidates.add(candidate);
    }
  }

  return candidates.size === 1 ? new Date([...candidates][0]) : null;
}

export async function POST(req: NextRequest) {
  const token = (await cookies()).get("session")?.value;
  const user: SessionPayload | null = token ? await verifyToken(token) : null;

  const body: unknown = await req.json();
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid booking request" }, { status: 400 });
  }

  const {
    photographerId,
    serviceLocationId,
    startDate,
    startTime,
    durationHours,
    location,
    type,
    messages,
    bookAsGuest,
    clientName: rawClientName,
    clientEmail: rawClientEmail,
    clientPhone: rawClientPhone,
  } = body as Record<string, unknown>;
  const isGuestBooking = bookAsGuest === true;
  if (!isGuestBooking && !user) {
    return NextResponse.json({ error: "Sign in to book with a client account, or continue as a guest" }, { status: 401 });
  }
  if (!isGuestBooking && user?.role !== "client") {
    return NextResponse.json({ error: "A client account is required for account bookings" }, { status: 403 });
  }

  const clientId = isGuestBooking ? null : Number(user?.id);
  const profileId = Number(photographerId);
  const hours = Number(durationHours);
  const clientName = isGuestBooking ? rawClientName : user?.fullname;
  const clientEmail = isGuestBooking ? rawClientEmail : user?.email;
  const clientPhone = rawClientPhone === undefined && user
    ? user.phoneNumber
    : rawClientPhone;

  if (
    (clientId !== null && (!Number.isSafeInteger(clientId) || clientId <= 0)) ||
    !Number.isSafeInteger(profileId) ||
    profileId <= 0 ||
    typeof clientName !== "string" ||
    !clientName.trim() ||
    clientName.trim().length > 255 ||
    typeof clientEmail !== "string" ||
    clientEmail.length > 255 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clientEmail.trim()) ||
    typeof clientPhone !== "string" ||
    clientPhone.length > 20 ||
    (isGuestBooking && !clientPhone.trim()) ||
    typeof serviceLocationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(serviceLocationId) ||
    typeof startDate !== "string" ||
    typeof startTime !== "string" ||
    !Number.isInteger(hours) ||
    hours < 1 ||
    hours > 24 ||
    typeof location !== "string" ||
    !location.trim() ||
    location.trim().length > 255 ||
    typeof type !== "string" ||
    !type.trim() ||
    type.trim().length > 255 ||
    typeof messages !== "string" ||
    messages.length > 255
  ) {
    return NextResponse.json({ error: "Invalid or missing booking details" }, { status: 400 });
  }

  try {
    const [photographer] = await db
      .select({
        id: photographer_profiles.id,
        hourlyRateMinor: photographer_profiles.hourlyRateMinor,
        currencyCode: photographer_profiles.currencyCode,
      })
      .from(photographer_profiles)
      .where(eq(photographer_profiles.id, profileId))
      .limit(1);

    if (!photographer) {
      return NextResponse.json({ error: "Photographer profile not found" }, { status: 404 });
    }

    const [serviceLocation] = await db
      .select({
        id: photographerLocations.id,
        timezone: photographerLocations.timezone,
      })
      .from(photographerLocations)
      .where(
        and(
          eq(photographerLocations.id, serviceLocationId),
          eq(photographerLocations.photographerId, photographer.id),
        ),
      )
      .limit(1);

    if (!serviceLocation) {
      return NextResponse.json({ error: "Select a valid photographer service location" }, { status: 400 });
    }

    const startAt = localAppointmentToUtc(startDate, startTime, serviceLocation.timezone);
    if (!startAt) {
      return NextResponse.json(
        { error: "That local time is invalid or ambiguous because of a daylight-saving transition" },
        { status: 400 },
      );
    }

    const totalPriceMinor = photographer.hourlyRateMinor * BigInt(hours);
    if (totalPriceMinor > maximumMinorAmount) {
      return NextResponse.json({ error: "Booking amount exceeds the supported limit" }, { status: 400 });
    }

    const [createdBooking] = await db
      .insert(booking)
      .values({
        clientId,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim().toLowerCase(),
        clientPhone: clientPhone.trim(),
        photographerId: photographer.id,
        serviceLocationId: serviceLocation.id,
        startDate,
        startTime,
        startAt,
        timezone: serviceLocation.timezone,
        durationHours: hours,
        location: location.trim(),
        type: type.trim(),
        status: "pending",
        messages,
        totalPriceMinor,
        currencyCode: photographer.currencyCode,
      })
      .returning({
        id: booking.id,
        startAt: booking.startAt,
        timezone: booking.timezone,
        totalPriceMinor: booking.totalPriceMinor,
        currencyCode: booking.currencyCode,
      });

    return NextResponse.json({
      message: "Booking created successfully",
      booking: {
        ...createdBooking,
        totalPriceMinor: createdBooking.totalPriceMinor.toString(),
      },
      success: true,
    });
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}

export async function GET() {
  const token = (await cookies()).get("session")?.value;
  const user: SessionPayload | null = token ? await verifyToken(token) : null;
  const clientId = Number(user?.id);

  if (!user || !Number.isSafeInteger(clientId) || clientId <= 0) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const bookings = await db
      .select()
      .from(booking)
      .where(and(eq(booking.clientId, clientId), eq(booking.status, "confirmed")));

    return NextResponse.json({
      bookings: bookings.map((item) => ({
        ...item,
        totalPriceMinor: item.totalPriceMinor.toString(),
        startAt: item.startAt.toISOString(),
      })),
      success: true,
    });
  } catch (error) {
    console.error("Booking retrieval error:", error);
    return NextResponse.json({ error: "Failed to retrieve bookings" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const token = (await cookies()).get("session")?.value;
  const user: SessionPayload | null = token ? await verifyToken(token) : null;
  const userId = Number(user?.id);
  if (!user || !Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await req.json();
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid booking update" }, { status: 400 });
  }
  const { bookingId, status } = body as Record<string, unknown>;
  const id = Number(bookingId);
  if (!Number.isSafeInteger(id) || id <= 0 || (status !== "confirmed" && status !== "cancelled")) {
    return NextResponse.json({ error: "Invalid booking update" }, { status: 400 });
  }

  try {
    const [existingBooking] = await db
      .select({
        id: booking.id,
        clientId: booking.clientId,
        photographerUserId: photographer_profiles.userId,
      })
      .from(booking)
      .innerJoin(photographer_profiles, eq(booking.photographerId, photographer_profiles.id))
      .where(eq(booking.id, id))
      .limit(1);

    if (!existingBooking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const isClient = existingBooking.clientId === userId;
    const isPhotographer = existingBooking.photographerUserId === userId;
    if (!isClient && !isPhotographer) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (isClient && status !== "cancelled") {
      return NextResponse.json({ error: "Clients may only cancel bookings" }, { status: 403 });
    }

    await db.update(booking).set({ status }).where(eq(booking.id, id));
    return NextResponse.json({ message: "Booking updated successfully", success: true });
  } catch (error) {
    console.error("Booking update error:", error);
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}
