
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getTimezonesForCountry } from "countries-and-timezones";
import { db } from "@/app/src";
import { countries } from "@/app/src/db/schema";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFlagEmoji(countryCode: string): string {
  if (!/^[A-Z]{2}$/.test(countryCode)) return "";

  return [...countryCode]
    .map((letter) =>
      String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65),
    )
    .join("");
}

export async function GET() {
  try {
    const rows = await db
      .select({
        name: countries.name,
        countryCode: countries.code,
        currencyCode: countries.currencyCode,
        locale: countries.locale,
        timezone: countries.timezone,
        apiData: countries.apiData,
      })
      .from(countries)
      .where(eq(countries.enabled, true))
      .orderBy(asc(countries.name));

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No enabled countries are configured" },
        { status: 503 },
      );
    }

    const result = rows.map((country) => {
      const apiData = isRecord(country.apiData)
        ? country.apiData
        : {};

      const flag = isRecord(apiData.flag)
        ? apiData.flag
        : {};
      const timezone = getTimezonesForCountry(country.countryCode)?.[0]?.name || country.timezone;

      return {
        ...apiData,
        name: country.name,
        countryCode: country.countryCode,
        currencyCode: country.currencyCode,
        locale: country.locale || `en-${country.countryCode}`,
        timezone,
        flag:
          typeof flag.emoji === "string"
            ? flag.emoji
            : toFlagEmoji(country.countryCode),
        flagUrl:
          typeof flag.url_svg === "string"
            ? flag.url_svg
            : "",
      };
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control":
          "public, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("COUNTRY_ENDPOINT_ERROR:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch countries",
        details:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 },
    );
  }
}
