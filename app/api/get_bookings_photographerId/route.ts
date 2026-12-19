import { NextResponse, NextRequest } from "next/server";
import { cookies } from "next/headers";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/app/src";
import { booking, photographer_profiles } from "@/app/src/db/schema";
import { verifyToken, type SessionPayload } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = (await cookies()).get("session")?.value;
  const user: SessionPayload | null = token ? await verifyToken(token) : null;
  const userId = Number(user?.id);
  if (!user || user.role !== "photographer" || !Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Unauthorized", success: false }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawProfileId = searchParams.get("photographerId") || searchParams.get("id");
  const profileId = Number(rawProfileId);
  if (!rawProfileId || !Number.isSafeInteger(profileId) || profileId <= 0) {
    return NextResponse.json({ error: "A valid photographer id is required", success: false }, { status: 400 });
  }

  try {
    const [ownedProfile] = await db
      .select({ id: photographer_profiles.id })
      .from(photographer_profiles)
      .where(and(
        eq(photographer_profiles.id, profileId),
        eq(photographer_profiles.userId, userId),
      ))
      .limit(1);

    if (!ownedProfile) {
      return NextResponse.json({ error: "Photographer profile not found", success: false }, { status: 404 });
    }

    const rows = await db
      .select()
      .from(booking)
      .where(eq(booking.photographerId, profileId))
      .orderBy(desc(booking.createdAt));

    return NextResponse.json({
      data: rows.map((item) => ({
        id: item.id,
        clientId: item.clientId,
        photographerId: item.photographerId,
        startTime: item.startTime,
        startDate: item.startDate,
        durationHours: item.durationHours,
        status: item.status,
        totalPriceMinor: item.totalPriceMinor.toString(),
        currencyCode: item.currencyCode,
        type: item.type,
        location: item.location,
        messages: item.messages,
        created_at: item.createdAt,
        client_name: item.clientName,
        client_email: item.clientEmail,
        client_phone: item.clientPhone,
      })),
      error: "",
      success: true,
    });
  } catch (error) {
    console.error("Failed to fetch photographer bookings:", error);
    return NextResponse.json({ error: "Failed to fetch photographer bookings", success: false }, { status: 500 });
  }
}