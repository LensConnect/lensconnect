# IP Location Form Autofill

## Does It Autofill Today?

No. `POST /api/ip` detects the request IP, looks up its approximate location when needed, stores the result on the authenticated user's `users` row, and returns the location data. No current frontend calls this endpoint or copies its response into form state.

IP geolocation can report a country such as `US`, plus an approximate city, region, timezone, and coordinates. VPNs, proxies, mobile networks, and provider accuracy can affect the result. Treat it as a suggestion, not a verified address.

## Current Request Behavior

1. The endpoint requires the `session` cookie. It gets the user ID from the verified session; an optional `?userId=` must match that user.
2. The endpoint checks the request IP from `x-forwarded-for` or `x-real-ip`.
3. If the IP matches `users.last_ip` and cached location data exists, it returns the database values without calling the external provider.
4. If the IP changed, it calls the provider using `REST_COUNTRIES_KEY`, saves the result, and returns it.
5. The response fields are `ip`, `countryCode`, `country`, `city`, `region`, `timezone`, `latitude`, `longitude`, and `isVpnOrProxy`.

## Autofill The Authenticated Setup Form

The natural place to use this endpoint is [`app/dashboard/setup/page.tsx`](../app/dashboard/setup/page.tsx), after signup has created the user's session. Its `FormData` already has `location` and `timezone` fields. The profile save request sends both to `/api/profiles`, which persists them.

Add an effect that runs once a user is available. Preserve any value the user has already entered, and handle failure without blocking setup:

```tsx
useEffect(() => {
  if (!user) return;

  let cancelled = false;

  async function prefillLocation() {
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

    const suggestedLocation = [data.city, data.region, data.country]
      .filter(Boolean)
      .join(", ");

    setFormData((current) => ({
      ...current,
      location: current.location || suggestedLocation,
      timezone: current.timezone || data.timezone || "",
    }));
  }

  void prefillLocation().catch((error) => {
    console.error("Could not prefill location from IP", error);
  });

  return () => {
    cancelled = true;
  };
}, [user]);
```

The user can review or edit the suggested values. On form submission, the existing `/api/profiles` request saves `location` to the profile and `timezone` to the user account. The cached IP fields remain separate and continue to represent the detected IP location.

## Signup Country Field

The signup form's `countryCode` is a selected account preference; it is not the setup form's free-text `location`. The current `/api/ip` endpoint cannot prefill signup before account creation because it requires an authenticated session. To preselect `US` on signup, add a separate server-side lookup flow designed for unauthenticated visitors, or apply the current endpoint after signup and ask the user to confirm the country. Do not send the provider API key to the browser.