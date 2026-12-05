import { NextResponse } from "next/server";
import { db } from "@/app/src";
import { currencies, jobpost } from "@/app/src/db/schema";
import { eq } from "drizzle-orm";
import { parseMinorUnits } from "@/lib/money";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      title,
      totalPriceMinor: rawTotalPriceMinor,
      currencyCode: rawCurrencyCode,
      description,
      category,
      status,
      duration_hours,
      date,
      location,
      clientId,
    } = body;
    const totalPriceMinor = parseMinorUnits(rawTotalPriceMinor);
    const currencyCode = typeof rawCurrencyCode === "string" ? rawCurrencyCode.toUpperCase() : "NGN";
    const [currency] = await db
      .select({ code: currencies.code })
      .from(currencies)
      .where(eq(currencies.code, currencyCode))
      .limit(1);

    if (
      !title ||
      !description ||
      !category ||
      !location ||
      !date ||
      !Number.isSafeInteger(Number(duration_hours)) ||
      Number(duration_hours) < 1 ||
      !Number.isSafeInteger(Number(clientId)) ||
      totalPriceMinor === null ||
      !currency
    ) {
      return NextResponse.json({ error: "Invalid job post details" }, { status: 400 });
    }

    await db.insert(jobpost).values({
      clientId: Number(clientId),
      title,
      description,
      category,
      status,
      duration_hours: Number(duration_hours),
      date: String(date).split("T")[0],
      location,
      totalPriceMinor,
      currencyCode,
    });

    return NextResponse.json(
      {
        message: "Job created successfully",
        success: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}