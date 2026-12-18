export function parseMajorToMinor(
  value: string | number,
  decimalPlaces: number,
): bigint | null {
  const raw = String(value).trim();
  const match = /^(0|[1-9]\d*)(?:\.(\d*))?$/.exec(raw);
  if (
    !match ||
    !Number.isInteger(decimalPlaces) ||
    decimalPlaces < 0 ||
    decimalPlaces > 6
  ) {
    return null;
  }

  const fraction = match[2] ?? "";
  if (fraction.length > decimalPlaces && /[1-9]/.test(fraction.slice(decimalPlaces))) {
    return null;
  }

  const scale = BigInt(10) ** BigInt(decimalPlaces);
  const whole = BigInt(match[1] ?? "0");
  const fractional = BigInt(fraction.slice(0, decimalPlaces).padEnd(decimalPlaces, "0") || "0");
  return whole * scale + fractional;
}

export function getCurrencyDecimalPlaces(currencyCode: string): number {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function parseMajorToMinorForCurrency(
  value: string | number,
  currencyCode: string,
): bigint | null {
  return parseMajorToMinor(value, getCurrencyDecimalPlaces(currencyCode));
}

export function parseMinorUnits(value: unknown): bigint | null {
  if (typeof value !== "string" || !/^(0|[1-9]\d*)$/.test(value)) {
    return null;
  }

  try {
    const amount = BigInt(value);
    return amount <= BigInt("9223372036854775807") ? amount : null;
  } catch {
    return null;
  }
}

export function minorToMajorString(
  amountMinor: string | bigint,
  currencyCode: string,
  locale = "en",
): string {
  const amount = BigInt(amountMinor);
  const decimalPlaces =
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const scale = BigInt(10) ** BigInt(decimalPlaces);
  const negative = amount < BigInt(0);
  const absolute = negative ? -amount : amount;
  const whole = absolute / scale;
  const fraction = absolute % scale;
  if (decimalPlaces === 0) return `${negative ? "-" : ""}${whole}`;
  return `${negative ? "-" : ""}${whole}.${fraction.toString().padStart(decimalPlaces, "0")}`;
}

export function minorToMajorNumber(
  amountMinor: string | bigint,
  currencyCode: string,
): number | null {
  const amount = BigInt(amountMinor);
  if (amount > BigInt(Number.MAX_SAFE_INTEGER) || amount < BigInt(Number.MIN_SAFE_INTEGER)) {
    return null;
  }
  const decimalPlaces =
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  return Number(amount) / 10 ** decimalPlaces;
}

export function formatMinorAmount(
  amountMinor: string | bigint,
  currencyCode: string,
  locale = "en",
): string {
  const amount = BigInt(amountMinor);
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
  });
  const decimalPlaces = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  const scale = BigInt(10) ** BigInt(decimalPlaces);
  const negative = amount < BigInt(0);
  const absolute = negative ? -amount : amount;
  const whole = absolute / scale;
  const fraction = absolute % scale;
  const template = formatter.formatToParts(negative ? BigInt(-1) : BigInt(1));
  const integerParts = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    useGrouping: true,
  })
    .formatToParts(whole)
    .filter((part) => part.type === "integer" || part.type === "group");
  const fractionText =
    decimalPlaces === 0
      ? ""
      : new Intl.NumberFormat(locale, {
          minimumIntegerDigits: decimalPlaces,
          maximumFractionDigits: 0,
          useGrouping: false,
        }).format(fraction);

  let insertedInteger = false;
  return template
    .flatMap((part) => {
      if (part.type === "integer" || part.type === "group") {
        if (insertedInteger) return [];
        insertedInteger = true;
        return integerParts;
      }
      if (part.type === "fraction") return [{ ...part, value: fractionText }];
      return [part];
    })
    .map((part) => part.value)
    .join("");
}
