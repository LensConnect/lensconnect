# Location-Based Signup and Content Guide

This guide explains how to handle signup country, VPNs, IP geolocation, photographer locations, and country-specific content in LensConnect. It is written for the current Next.js and Drizzle implementation.

## Short Recommendation

If a user signs up with Nigeria as their country and later uses a VPN whose exit location is in the United States, do **not** make them select their signup country again. Keep their chosen account country as Nigeria. Record the detected IP country as a separate, temporary signal (United States in this example). Let the user choose a different browsing market when they want to see photographers in another country.

Use these values for different jobs:

| Value | Meaning | Use it for |
| --- | --- | --- |
| Account country (`users.countryCode`) | Country the user selected for their account | Account defaults, user-confirmed preferences |
| IP country (`users.ipCountryCode`) | Country the current internet connection appears to be in | Optional suggestion, fraud/security signals, approximate local defaults |
| Discovery market | Country the user wants to browse right now | Selecting photographers and country-specific marketplace content |
| Photographer service country (`photographer_locations.countryCode`) | Country where a photographer offers services | Correctly filtering photographers by country |
| Locale (`users.preferredLocale`) | Language and formatting preference | UI language, dates, number formatting |
| Currency (`users.preferredCurrency`, photographer/job currency) | Currency in which money is expressed | Price labels and payments; do not infer price from IP alone |

A VPN changes the IP country, not the user's real home, account country, preferred language, or the countries where a photographer works.

## What the Current Code Does

- Signup in [`app/signup/page.tsx`](../app/signup/page.tsx) requires a country selection. It sets `countryCode`, `preferredCurrency`, and `timezone` from that selection. The signup page does not currently make an IP lookup.
- The IP route in [`app/api/ip/route.ts`](../app/api/ip/route.ts) requires a signed-in session. It reads the request IP, returns cached data when that IP has not changed, and calls the external provider when the IP changes. It saves the result in `lastIp`, `ipCountryCode`, `ipCountry`, `ipCity`, `ipRegion`, `ipTimezone`, coordinates, and `ipLocationUpdatedAt`.
- The IP route does not update `users.countryCode` or `preferredCurrency`. Keep those separate.
- Photographer locations are represented in `photographer_locations`, including `countryCode`, city, region, coordinates, and timezone. This is the right source for country-based photographer discovery.
- The discovery page in [`app/photographers/page.tsx`](../app/photographers/page.tsx) currently filters a free-text `location` string in the browser. The profile endpoint in [`app/api/get_photographer_profiles/route.ts`](../app/api/get_photographer_profiles/route.ts) does not currently filter by country code.
- The current `photographer_profiles.location` field is human-readable text. Text such as `London, UK` is useful to display, but should not be the only source used for reliable country filtering.

## Recommended User Flow

### 1. Ask for the Account Country at Signup

Keep the country select. Label it clearly, for example **Country/region for my account** or **Country where I am based**. The user should choose it because IP geolocation cannot reliably tell you this, especially when they use a VPN, travel, or share a network.

If you use IP to suggest a signup country in the future, show it as a suggestion and let the user confirm or change it. Do not silently overwrite a value they selected. The existing `/api/ip` route cannot be called before signup because it requires the authenticated session cookie.

### 2. Store IP Country Separately

After signup and session creation, the app may call `POST /api/ip`. That request updates the cached IP fields only. If the person later changes VPN exit country, the next request sees a new IP and refreshes the IP cache. Their account country remains unchanged.

Example after the user is signed in:

```tsx
useEffect(() => {
  if (!user) return;

  let cancelled = false;

  async function loadIpSuggestion() {
    const response = await fetch("/api/ip", { method: "POST" });
    if (!response.ok) return;

    const data: {
      countryCode: string | null;
      country: string | null;
      city: string | null;
      region: string | null;
      timezone: string | null;
    } = await response.json();

    if (cancelled) return;

    // Use this for a suggestion or temporary default, not to rewrite account country.
    setDetectedLocation(data);
  }

  void loadIpSuggestion().catch((error) => {
    console.error("Could not load IP location", error);
  });

  return () => {
    cancelled = true;
  };
}, [user]);
```

`setDetectedLocation` above is illustrative state; add it only if the page needs to show a suggestion. The endpoint requires no `userId` query parameter because it gets the user ID from the session.

### 3. Let the User Choose a Discovery Market

Add a country/region selector to the photographer discovery page. Its value means **show me photographers serving this country**, not **where does my IP say I am**. A good default order is:

1. A country the user explicitly selected for discovery on this visit.
2. The user's saved account country, if it makes sense for the product.
3. An IP-derived suggestion, clearly marked as a suggestion.
4. A product default such as Nigeria, if none of the above is available.

Do not make the IP country the only way to choose the market. VPNs and travel make it wrong for some users. Preserve an explicit selection in the URL, such as `/photographers?country=GB`, so the choice is shareable and refresh-safe. The user should be able to change it at any time.

For this first version, keep the discovery selection in page state and the URL. If the product later needs to remember it across devices, add a separate `preferredMarketCountryCode` column. Do not reuse `users.countryCode` for both account country and browsing market; that makes the data ambiguous.

### 4. Filter by Photographer Service Country

Use `photographer_locations.countryCode` for matching. Use ISO 3166-1 alpha-2 codes: United States is `US`, Nigeria is `NG`, Poland is `PL`, and the United Kingdom is `GB` (not `UK`). A photographer can have more than one service location, which is why the locations table is better than a single free-text field.

The following SQL shows the shape of the server-side filter. Validate the incoming value before using it, and keep it parameterized through Drizzle's `sql` template:

```ts
const countryCode = req.nextUrl.searchParams.get("country")?.trim().toUpperCase();

if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
  return NextResponse.json({ error: "Invalid country code" }, { status: 400 });
}

const result = await db.execute(sql`
  SELECT DISTINCT
    p.id,
    p."userId",
    p.fullname,
    p.location,
    p.bio,
    p.hourly_rate_minor AS "hourlyRateMinor",
    p.currency_code AS "currencyCode",
    p.specialties,
    p.profile_image_url,
    p.availability
  FROM photographer_profiles p
  INNER JOIN photographer_locations l
    ON l.photographer_id = p.id
  WHERE p.role = 'photographer'
    AND l.country_code = ${countryCode}
`);
```

Use a separate query branch when no country is selected; do not accidentally join/filter by `NULL` and return no results. Keep returning the existing profile fields expected by the cards. The current `/api/get_photographer_profiles` route and discovery page will need a small change to accept and send the `country` parameter; the code above is a pattern to adapt, not a change already present in the app.

In the page, read the selected market and send it to the API:

```ts
const params = new URLSearchParams();
if (marketCountry) params.set("country", marketCountry);

const response = await fetch(`/api/get_photographer_profiles?${params.toString()}`);
```

When the user changes the selector, update the URL and fetch the results again. Always keep the location text search as an optional additional filter (for example, London within the UK); a country filter and a city search answer different questions.

## Country-Specific Page Content

First decide what “location-based content” means in your product. It can refer to several separate things:

- **Photographer results:** Filter by service country/city using structured photographer locations.
- **UI language:** Use the user's locale, not IP country. An American IP does not necessarily mean the person wants English-US text.
- **Prices:** Each photographer or job already has a currency code. Format the stored currency correctly; don't change the amount just because a VPN reports another country. If you later convert currencies, use a real exchange-rate source and label the conversion.
- **Country-specific editorial content:** Select a curated content set by the selected discovery market or a page-level country selector. Provide a sensible fallback when that country has no content.
- **Dates and times:** Use the selected event/service location's timezone when showing an appointment. The browser timezone can be useful as a default for the viewer, but it does not identify their country.

Keep these concerns independent. For example, a user can browse photographers in Poland, use an English UI, and pay in USD.

## If Signup Needs an IP Suggestion Before Login

Do not loosen `/api/ip` authentication just to make signup call it. That route reads and writes a signed-in user's database row. Instead, choose one of these approaches:

- Simplest and most reliable: keep requiring users to select their country during signup. This is already implemented.
- If you want a suggestion: create a separate, narrow server endpoint that detects IP and returns only a country suggestion. Keep the provider key on the server, add rate limiting and short-lived caching, and do not write to a user row before an account exists. Let the user confirm the suggestion.
- Avoid calling the paid/provider API directly from browser code. That would expose the API key and enable abuse.

A consent-based browser geolocation prompt is another option when you need a user's precise position for nearby search, but it asks for more sensitive information and requires permission. It is not necessary just to suggest a country.

## IP and VPN Reliability Notes

- IP location is approximate. It often identifies a VPN exit, mobile carrier gateway, or corporate proxy rather than a person's home.
- A VPN switch should update `ipCountryCode` on the next IP lookup, but should not change account country, currency, profile location, or photographer service location.
- The route uses forwarding headers. In production, configure the hosting proxy correctly and trust only headers set by that proxy; clients can spoof forwarding headers if the server accepts untrusted values.
- The route has a fixed development fallback IP (`102.89.23.10`). That is for development only; it does not represent the developer's current network. Test actual IP-change behavior in a trusted deployed/staging environment or use controlled test data.
- Avoid showing or logging raw IP addresses. The current endpoint includes `ip` in its JSON response; remove that field from the browser response if the UI does not need it.
- If the IP provider is unavailable, the signup flow and photographer browsing should still work using the user's explicit country selection and normal fallback content.

## Suggested Implementation Order

1. Keep the existing required signup country select and explain what that country means.
2. Keep `users.countryCode` as the user-selected account country; keep `users.ipCountryCode` as the latest detected network country.
3. If useful, call `/api/ip` after login and show its result as an optional suggestion, never a forced change.
4. Add a discovery market selector whose value is an ISO country code and which can be set via a URL parameter.
5. Update `/api/get_photographer_profiles` to filter results by `photographer_locations.countryCode` when a market is selected.
6. Ensure photographer onboarding lets a photographer add one or more service locations with country code, city, and timezone.
7. Keep currency, locale, service location, and IP location as separate settings.
8. Add automated tests and manually verify with `US`, `NG`, `PL`, and `GB` selections.

## Test Scenarios

| Scenario | Expected behavior |
| --- | --- |
| Account country `NG`; current IP resolves to `US` | Account country stays `NG`; IP cache says `US`; user can choose the US discovery market |
| Same user switches VPN to Poland | Next `/api/ip` request refreshes IP cache to `PL`; account country remains unchanged |
| User selects `GB` in discovery | API returns photographers with a `GB` service location, regardless of the user's IP country |
| No country is selected | Use the documented default/fallback and do not fail the page |
| IP provider times out | Continue using account/discovery selection; do not block signup or browsing |
| Photographer has service locations in `GB` and `PL` | They can appear in both markets, but only when their matching service location is selected |

## Terms

- **IP geolocation:** An estimate of where an internet connection exits to the public internet.
- **VPN exit location:** The country of the server the VPN uses to reach the internet. This is often what an IP lookup sees.
- **Declared/account country:** A value selected or confirmed by the user.
- **Discovery market:** The country whose photographers or marketplace content the visitor wants to browse.
- **Service location:** A country/city where a photographer actually offers services.
- **Locale:** Language and regional formatting preference, such as `en-GB`; it is not the same thing as a country code.
