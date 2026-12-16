import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { db } from "@/app/src";
import { countries, currencies, users } from "@/app/src/db/schema";
import { createSessionCookie } from "@/lib/auth";


export async function isRealEmail(email: string): Promise<boolean> {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return false;
  const apiKey = process.env.EMAIL_SERVER_VERIFICATION_KEY;
  if (!apiKey) return true;

  try {
    const url = new URL("https://emailreputation.abstractapi.com/v1/");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("email", email);
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      console.error("Email verification API error:", res.status);
      return true;
    }

    const data: unknown = await res.json();
    if (typeof data !== "object" || data === null || !("deliverability" in data)) {
      return false;
    }
    return data.deliverability === "DELIVERABLE";
  } catch (error) {
    console.error("Email verification request failed:", error);
    return true;
  }
}

export async function POST(req: Request) {
  try {
    // Parse request body
    const body = await req.json();

    const {
      fullname,
      email,
      password,
      role,
      phoneNumber,
      preferredLocale,
      countryCode,
      preferredCurrency,
      timezone,
    } = body;

   

    if (!fullname || !email || !password || !role || !phoneNumber || !preferredLocale) {
      return NextResponse.json(
        {
          error:
            "Full name, email, password, and role are required",
        },
        { status: 400 }
      );
    }

   

    const normalizedFullname = String(fullname).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!normalizedFullname) {
      return NextResponse.json(
        {
          error: "Full name is required",
        },
        { status: 400 }
      );
    }

    if (!normalizedEmail) {
      return NextResponse.json(
        {
          error: "Email is required",
        },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        {
          error: "Password is required",
        },
        { status: 400 }
      );
    }

    if (!["client", "photographer"].includes(role)) {
      return NextResponse.json(
        {
          error:
            "Invalid role. Must be 'client' or 'photographer'",
        },
        { status: 400 }
      );
    }

    if (timezone !== undefined) {
      if (typeof timezone !== "string" || !timezone.trim()) {
        return NextResponse.json({ error: "A valid IANA time zone is required" }, { status: 400 });
      }
      try {
        new Intl.DateTimeFormat("en", { timeZone: timezone.trim() }).format();
      } catch {
        return NextResponse.json({ error: "Time zone must be a valid IANA time zone" }, { status: 400 });
      }
    }

    const normalizedCountryCode =
      typeof countryCode === "string" && /^[A-Za-z]{2}$/.test(countryCode.trim())
        ? countryCode.trim().toUpperCase()
        : null;
    const normalizedPreferredCurrency =
      typeof preferredCurrency === "string" && /^[A-Za-z]{3}$/.test(preferredCurrency.trim())
        ? preferredCurrency.trim().toUpperCase()
        : null;

    if (normalizedPreferredCurrency) {
      const [currency] = await db
        .select({ code: currencies.code })
        .from(currencies)
        .where(eq(currencies.code, normalizedPreferredCurrency))
        .limit(1);
      if (!currency) {
        return NextResponse.json(
          { error: "Unsupported preferred currency" },
          { status: 400 },
        );
      }
    }

    let storedCountryCode: string | null = null;
    if (normalizedCountryCode) {
      const [country] = await db
        .select({ code: countries.code })
        .from(countries)
        .where(eq(countries.code, normalizedCountryCode))
        .limit(1);
      if (country) storedCountryCode = country.code;
    }

    if (!(await isRealEmail(normalizedEmail))) {
      return NextResponse.json(
        { error: "Enter a deliverable email address" },
        { status: 400 },
      );
    }

    
    const existingUser = await db
      .select({
        id: users.id,
      })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingUser.length > 0) {
      return NextResponse.json(
        {
          error: "An account with this email already exists",
        },
        { status: 409 }
      );
    }

    

    

    const passwordHash = await bcrypt.hash(
      String(password),
      12
    );

    
    await db.insert(users).values({
      fullname: normalizedFullname,
      email: normalizedEmail,
      role,
      phoneNumber,
      preferredLocale,
      ...(storedCountryCode ? { countryCode: storedCountryCode } : {}),
      ...(normalizedPreferredCurrency ? { preferredCurrency: normalizedPreferredCurrency } : {}),
      ...(typeof timezone === "string" ? { timezone: timezone.trim() } : {}),
      passwordHash,
    });

    
    const [createdUser] = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        phoneNumber: users.phoneNumber,
        preferredLocale: users.preferredLocale,
        countryCode: users.countryCode,
        preferredCurrency: users.preferredCurrency,
        timezone: users.timezone,
        fullname: users.fullname,
      })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!createdUser) {
      return NextResponse.json(
        {
          error:
            "User was created but could not be retrieved",
        },
        { status: 500 }
      );
    }

    await createSessionCookie({
      id: String(createdUser.id),
      email: createdUser.email,
      role: createdUser.role,
      fullname: createdUser.fullname,
      phoneNumber: createdUser.phoneNumber ?? "",
      preferredLocale: createdUser.preferredLocale ?? "",
      countryCode: createdUser.countryCode ?? "",
      preferredCurrency: createdUser.preferredCurrency ?? "",
      timezone: createdUser.timezone ?? "Africa/Lagos",
    });

   

    return NextResponse.json(
      {
        message: "User created successfully",
        user: createdUser,
      },
      { status: 201 }
    );
  } catch (error) {
   
    console.error("Signup route error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Signup failed";

    
    if (
      message.includes("Duplicate entry") ||
      message.toLowerCase().includes("unique")
    ) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}