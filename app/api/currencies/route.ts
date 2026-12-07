import { NextResponse } from "next/server";
import { db } from "@/app/src";
import { asc, eq, sql } from "drizzle-orm";
import { currencies } from "@/app/src/db/schema";

interface ValidCurrency {
  code: string;
  name: string;
  symbol: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST() {
  try {
    const apiKey = process.env.REST_COUNTRIES_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Currency service is not configured" },
        { status: 500 }
      );
    }

    const res = await fetch(
      "https://api.restcountries.com/currencies/v1/symbols",
      {
        headers: { Authorization: apiKey },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      console.error(`Currency provider returned status ${res.status}`);
      return NextResponse.json(
        { error: "Failed to fetch currencies from API" },
        { status: 502 }
      );
    }

    const payload: unknown = await res.json();
    if (
      !isRecord(payload) ||
      !isRecord(payload.data) ||
      !Array.isArray(payload.data.objects)
    ) {
      throw new TypeError("Currency provider returned an invalid response");
    }

    const validCurrencies = payload.data.objects.filter(
      (item): item is ValidCurrency =>
        isRecord(item) &&
        typeof item.code === "string" &&
        /^[A-Z]{3}$/.test(item.code) &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        typeof item.symbol === "string" &&
        item.symbol.trim().length > 0
    );

    if (validCurrencies.length === 0) {
      return NextResponse.json(
        { message: "No valid currencies returned from API", success: false },
        { status: 502 }
      );
    }

    const valueChunks = validCurrencies.map(
      (currency) => sql`(${currency.code}, ${currency.name}, ${currency.symbol})`
    );

    await db.execute(sql`
      INSERT INTO currencies (code, name, symbol)
      VALUES ${sql.join(valueChunks, sql`, `)}
      ON CONFLICT (code) DO UPDATE
      SET name = EXCLUDED.name, symbol = EXCLUDED.symbol
    `);

    return NextResponse.json(
      {
        message: "Currencies added successfully",
        count: validCurrencies.length,
        success: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to sync currencies:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}


export async function GET() {
  try {
    const currencyList = await db
      .select({
        code: currencies.code,
        name: currencies.name,
        symbol: currencies.symbol,
      })
      .from(currencies)
      .where(eq(currencies.enabled, true))
      .orderBy(asc(currencies.code));

    return NextResponse.json({ currencies: currencyList });
  } catch (error) {
    console.error("Failed to fetch currencies:", error);
    return NextResponse.json(
      { error: "Failed to fetch currencies" },
      { status: 500 }
    );
  }
}
