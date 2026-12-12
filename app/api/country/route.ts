import { NextResponse } from "next/server";

interface CountryRecord {
  name: string;
  countryCode: string;
  flag: string;
  flagUrl: string;
  currencyCode: string;
  timezone: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toCountryRecord(value: unknown): CountryRecord | null {
  if (!isRecord(value) || !isRecord(value.names) || !isRecord(value.codes) || !isRecord(value.flag)) {
    return null;
  }

  const name = value.names.common;
  const code = value.codes.alpha_2;
  const flag = value.flag.emoji;
  const flagUrl = value.flag.url_svg;
  const currencyCode = isRecord(value.currencies) ? Object.keys(value.currencies)[0] : undefined;
  const timezone = Array.isArray(value.timezones) && typeof value.timezones[0] === "string"
    ? value.timezones[0]
    : "";

  if (typeof name !== "string" || !name.trim()) return null;

  const countryCode = typeof code === "string" && /^[A-Za-z]{2}$/.test(code)
    ? code.toUpperCase()
    : "";

  return {
    name,
    countryCode,
    flag: typeof flag === "string" ? flag : "",
    flagUrl: typeof flagUrl === "string" && /^https:\/\//.test(flagUrl) ? flagUrl : "",
    currencyCode: typeof currencyCode === "string" ? currencyCode.toUpperCase() : "",
    timezone,
  };
}

export async function GET() {
  const apiKey = process.env.REST_COUNTRIES_KEY;
  if (!apiKey) {
    console.error("REST_COUNTRIES_KEY is not configured");
    return NextResponse.json({ error: "Country service is not configured" }, { status: 500 });
  }

  try {
    const countries: CountryRecord[] = [];
    const pageSize = 100;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      const url = new URL("https://api.restcountries.com/countries/v5");
      url.searchParams.set(
        "response_fields",
        "names.common,codes.alpha_2,flag.emoji,flag.url_svg,currencies,timezones",
      );
      url.searchParams.set("limit", String(pageSize));
      url.searchParams.set("offset", String(offset));

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        next: { revalidate: 86400 },
      });
      if (!response.ok) {
        console.error(`Country provider returned status ${response.status}`);
        return NextResponse.json({ error: "Failed to fetch country data" }, { status: 502 });
      }

      const payload: unknown = await response.json();
      if (!isRecord(payload) || !isRecord(payload.data)) {
        throw new TypeError("Country provider returned an invalid response");
      }

      const data = payload.data;
      if (!Array.isArray(data.objects) || !isRecord(data.meta) || typeof data.meta.more !== "boolean") {
        throw new TypeError("Country provider returned invalid pagination data");
      }

      const pageCountries = data.objects
        .map(toCountryRecord)
        .filter((country): country is CountryRecord => country !== null);
      countries.push(...pageCountries);

      hasMore = data.meta.more;
      if (hasMore && data.objects.length === 0) {
        throw new Error("Country provider returned an empty page with more results");
      }
      offset += data.objects.length;
    }

    if (countries.length === 0) {
      throw new Error("Country provider returned no valid country records");
    }

    countries.sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json(countries, {
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("Failed to fetch country data", error);
    return NextResponse.json({ error: "Failed to fetch country data" }, { status: 500});
  }
}
