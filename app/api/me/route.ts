import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { db } from "@/app/src";
import { users } from "@/app/src/db/schema";
import { verifyToken } from "@/lib/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;

    if (!sessionCookie) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(sessionCookie);
    if (!payload) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const userId = Number(payload.id);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        fullname: users.fullname,
        role: users.role,
        phoneNumber: users.phoneNumber,
        countryCode: users.countryCode,
        preferredCurrency: users.preferredCurrency,
        preferredLocale: users.preferredLocale,
        timezone: users.timezone,
        profile_image_url: users.profile_image_url,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("ME route error:", error);
    return NextResponse.json({ error: "Failed to fetch user data" }, { status: 500 });
  }
}