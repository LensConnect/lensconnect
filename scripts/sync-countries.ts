import { sql } from "drizzle-orm";
import { db } from "../app/src";
import { countries, currencies } from "../app/src/db/schema";

interface CountryCurrency {
  code: string;
  name: string;
  symbol: string;
}

interface CountrySeed {
  code: string;
  name: string;
  currencyCode: string;
  locale: string;
  timezone: string;
  phoneCode: string | null;
  enabled: true;
  apiData: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseCurrencies(value: unknown): CountryCurrency[] {
  const entries: Array<[string, unknown]> = Array.isArray(value)
    ? value.flatMap((item) =>
        isRecord(item) && typeof item.code === "string"
          ? [[item.code, item] as [string, unknown]]
          : [],
      )
    : isRecord(value)
      ? Object.entries(value)
      : [];

  return entries.flatMap(([rawCode, rawCurrency]) => {
    const code = rawCode.toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) return [];

    const currency = isRecord(rawCurrency) ? rawCurrency : {};
    const name = typeof currency.name === "string" && currency.name.trim()
      ? currency.name.trim()
      : code;
    const symbol = typeof currency.symbol === "string" && currency.symbol.trim()
      ? currency.symbol.trim().slice(0, 10)
      : code;

    return [{ code, name: name.slice(0, 100), symbol }];
  });
}

function toCountrySeed(value: unknown): CountrySeed | null {
  if (!isRecord(value) || !isRecord(value.names) || !isRecord(value.codes)) return null;

  const name = value.names.common;
  const rawCode = value.codes.alpha_2;
  if (typeof name !== "string" || typeof rawCode !== "string") return null;

  const code = rawCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;

  const currency = parseCurrencies(value.currencies)[0];
  if (!currency) return null;

  const languageCodes = isRecord(value.languages) ? Object.keys(value.languages) : [];
  let locale = `en-${code}`;
  if (languageCodes[0]) {
    try {
      locale = Intl.getCanonicalLocales(`${languageCodes[0]}-${code}`)[0] || locale;
    } catch {
      // Keep the valid English locale fallback.
    }
  }

  const timezone = Array.isArray(value.timezones)
    ? value.timezones.find((item): item is string => typeof item === "string") || "UTC"
    : "UTC";
  const callingCode = Array.isArray(value.calling_codes)
    ? value.calling_codes.find((item): item is string => typeof item === "string" && item.length > 0)
    : undefined;

  return {
    code,
    name: name.trim().slice(0, 100),
    currencyCode: currency.code,
    locale,
    timezone: timezone.slice(0, 100),
    phoneCode: callingCode ? `+${callingCode.replace(/^\+/, "")}`.slice(0, 10) : null,
    enabled: true,
    apiData: value,
  };
}

async function syncCountries() {
  const apiKey = process.env.REST_COUNTRIES_KEY;
  if (!apiKey) throw new Error("REST_COUNTRIES_KEY is not configured");

  const countryRows = new Map<string, CountrySeed>();
  const currencyRows = new Map<string, CountryCurrency>();
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const url = new URL("https://api.restcountries.com/countries/v5");
    url.searchParams.set(
      "response_fields",
      "names.common,names.official,codes.alpha_2,codes.alpha_3,flag.emoji,flag.url_svg,currencies,languages,timezones,calling_codes",
    );
    url.searchParams.set("limit", "100");
    url.searchParams.set("offset", String(offset));

    const response = await fetch(url, { method:"GET",
      headers: { "Authorization": `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Country provider returned status ${response.status}`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || !isRecord(payload.data)) {
      throw new TypeError("Country provider returned an invalid response");
    }

    const data = payload.data;
    if (!Array.isArray(data.objects) || !isRecord(data.meta) || typeof data.meta.more !== "boolean") {
      throw new TypeError("Country provider returned invalid pagination data");
    }

    for (const item of data.objects) {
      const country = toCountrySeed(item);
      if (!country) continue;

      countryRows.set(country.code, country);
      for (const currency of parseCurrencies(isRecord(item) ? item.currencies : undefined)) {
        if (!currencyRows.has(currency.code)) currencyRows.set(currency.code, currency);
      }
    }

    hasMore = data.meta.more;
    if (hasMore && data.objects.length === 0) {
      throw new Error("Country provider returned an empty page with more results");
    }
    offset += data.objects.length;
  }

  if (countryRows.size === 0) throw new Error("No valid country records were returned");

  await db.transaction(async (transaction) => {
    await transaction
      .insert(currencies)
      .values([...currencyRows.values()])
      .onConflictDoNothing();

    await transaction
      .insert(countries)
      .values([...countryRows.values()])
      .onConflictDoUpdate({
        target: countries.code,
        set: {
          name: sql`excluded.name`,
          currencyCode: sql`excluded.currency_code`,
          locale: sql`excluded.locale`,
          timezone: sql`excluded.timezone`,
          phoneCode: sql`excluded.phone_code`,
          enabled: true,
          apiData: sql`excluded.api_data`,
        },
      });
  });

  console.log(`Synced ${countryRows.size} countries and ${currencyRows.size} currencies`);
}

syncCountries()
  .catch((error: unknown) => {
    console.error("Country sync failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$client.end();
  });