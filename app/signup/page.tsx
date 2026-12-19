"use client";

import type React from "react";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Camera, LoaderCircle, Search } from "lucide-react";
import { toast } from "sonner";

import PhoneInput from "react-phone-number-input";
import { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";
import { ShutterlyLogo } from "@/components/shutterly-logo";

type Role = "client" | "photographer";
type FormData = {
  fullname: string;
  phonenumber: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: Role;
  countryCode: string;
  preferredCurrency: string;
  preferredLocale: string;
  timezone: string;
};
type FormErrors = Partial<Record<keyof FormData, string>>;

interface CountryResponse {
  name: string;
  countryCode: string;
  flag: string;
  flagUrl: string;
  currencyCode: string;
  locale: string;
  timezone: string;
}

export default function SignupPage() {
  const searchParams = useSearchParams();
  const requestedRole = searchParams.get("role");
  const defaultRole: Role = requestedRole === "photographer" ? "photographer" : "client";
  const [formData, setFormData] = useState<FormData>({
    fullname: "",
    email: "",
    password: "",
    countryCode: "",
    preferredCurrency: "",
    preferredLocale: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    confirmPassword: "",
    phonenumber: "",
    role: defaultRole,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { signup } = useAuth();
  const [countries, setCountries] = useState<CountryResponse[]>([]);
  const [countryLoadError, setCountryLoadError] = useState("");

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const fullname = formData.fullname.trim();
    const phonenumber = formData.phonenumber.trim();
    const email = formData.email.trim();
    const countryCode = formData.countryCode.trim();
    if (!fullname) nextErrors.fullname = "Full name is required.";
    if (!email) nextErrors.email = "Email is required.";
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (!countryCode) nextErrors.preferredLocale = "Country is required.";
    if (!phonenumber) nextErrors.phonenumber = "Phone number is required.";
    else if (!isValidPhoneNumber(phonenumber)) nextErrors.phonenumber = "Enter a valid phone number.";
    if (!formData.password) nextErrors.password = "Password is required.";
    else if (formData.password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (!formData.confirmPassword) nextErrors.confirmPassword = "Confirm your password.";
    else if (formData.password !== formData.confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsLoading(true);
    try {
      await signup(
        email,
        formData.password,
        fullname,
        phonenumber,
        formData.preferredLocale || Intl.DateTimeFormat().resolvedOptions().locale,
        formData.countryCode,
        formData.preferredCurrency,
        formData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        formData.role,
      );
      toast.success("Your account is ready.");
      router.replace(formData.role === "client" ? "/dashboard/client" : "/dashboard/setup");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Account creation failed. Try again.";
      setErrors((current) => ({ ...current, email: message }));
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchCountries = async () => {
    try {
      const response = await fetch("/api/country",{ method: "GET",
        headers: { "Content-Type": "application/json" },
        next: { revalidate: 86400 }
      });
      if (!response.ok) {
        throw new Error(`Country request failed with status ${response.status}`);
      }

      const payload: unknown = await response.json();
      if (
        !Array.isArray(payload) ||
        !payload.every(
          (country): country is CountryResponse =>
            typeof country === "object" &&
            country !== null &&
            typeof country.name === "string" &&
            typeof country.countryCode === "string" &&
            typeof country.flag === "string" &&
            typeof country.flagUrl === "string" &&
            typeof country.currencyCode === "string" &&
            typeof country.locale === "string" &&
            typeof country.timezone === "string",
        )
      ) {
        throw new TypeError("Country response must be an array of countries");
      }

      setCountries(payload);
      setCountryLoadError("");
    } catch (error) {
      console.error("Failed to load countries", error);
      setCountryLoadError("Unable to load countries. Please try again later.");
    }
  };

  useEffect(() => {
    fetchCountries();
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header />

      <main className="mx-auto grid max-w-[1320px] items-center gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:min-h-[calc(100dvh-145px)] lg:grid-cols-[minmax(0,0.92fr)_minmax(520px,1.08fr)] lg:gap-16 lg:py-12">
        <figure className="order-2 relative m-0 hidden min-w-0 lg:block">
          <div className="relative aspect-[0.94/1] max-h-[750px] overflow-hidden bg-wash">
            <Image src="/professional-portrait.png" alt="Illustrative portrait photograph, not a Shutterly photographer profile" fill sizes="(min-width: 1024px) 48vw, 100vw" className="object-cover object-[50%_35%]" priority />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#111914]/70 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white sm:p-9">
              <p className="mb-3 text-[13px] font-medium text-white/90">For photographers building their business,</p>
              <p className="m-0 max-w-[490px] font-serif text-[34px] leading-[1.08] tracking-[-0.035em] sm:text-[42px]">and clients looking for the right creative fit.</p>
            </div>
          </div>
          <figcaption className="mt-3 text-[13px] leading-5 text-muted-foreground">Illustrative portrait. Photographers add and manage their own portfolio work.</figcaption>
        </figure>

        <section aria-labelledby="create-account-title" className="order-1 mx-auto w-full max-w-[560px] py-2 sm:py-4 lg:mx-0 lg:justify-self-end">
          <h1 id="create-account-title" className="font-serif text-[38px] leading-[1.04] tracking-[-0.045em] sm:text-[46px]">Create your account</h1>
          <p className="mt-3 max-w-[500px] text-[15px] leading-6 text-muted-foreground">Create an account to grow your photography business or find a photographer for your project.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4" aria-label="Create a Shutterly account">
            <div className="space-y-1.5">
              <Label htmlFor="fullname" className="text-sm font-semibold">Full name</Label>
              <Input id="fullname" name="fullname" type="text" autoComplete="name" placeholder="Your full name" value={formData.fullname} onChange={(event) => handleChange("fullname", event.target.value)} aria-invalid={Boolean(errors.fullname)} aria-describedby={errors.fullname ? "fullname-error" : undefined} className="h-12 rounded-[6px] border-line-strong bg-surface px-3.5 text-[15px] focus-visible:border-forest focus-visible:ring-forest/25" />
              {errors.fullname && <p id="fullname-error" className="text-[13px] text-destructive" role="alert">{errors.fullname}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-semibold">Email address</Label>
              <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={formData.email} onChange={(event) => handleChange("email", event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} className="h-12 rounded-[6px] border-line-strong bg-surface px-3.5 text-[15px] focus-visible:border-forest focus-visible:ring-forest/25" />
              {errors.email && <p id="email-error" className="text-[13px] text-destructive" role="alert">{errors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="country" className="text-sm font-semibold">Country</Label>
              <Select
                value={formData.countryCode}
                onValueChange={(value) => {
                  const selectedCountry = countries.find((country) => country.countryCode === value);
                  let selectedTimezone = formData.timezone;
                  if (selectedCountry?.timezone) {
                    try {
                      new Intl.DateTimeFormat("en", { timeZone: selectedCountry.timezone }).format();
                      selectedTimezone = selectedCountry.timezone;
                    } catch {
                      // Country data may provide a UTC offset rather than an IANA timezone.
                    }
                  }
                  setFormData((current) => ({
                    ...current,
                    countryCode: value,
                    preferredCurrency: selectedCountry?.currencyCode || "",
                    preferredLocale: selectedCountry?.locale || `en-${value.toUpperCase()}`,
                    timezone: selectedTimezone || current.timezone || "UTC",
                  }));
                  setErrors((current) => ({ ...current, preferredLocale: undefined }));
                }}
                disabled={countries.length === 0}
              >
                <SelectTrigger
                  id="country"
                  aria-label="Country"
                  aria-invalid={Boolean(errors.preferredLocale)}
                  aria-describedby={errors.preferredLocale ? "country-error" : undefined}
                  className={`h-12 w-full rounded-[6px] border px-3.5 text-[15px] shadow-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/25 ${errors.preferredLocale ? "border-destructive" : "border-line-strong"} bg-surface`}
                >
                  <SelectValue placeholder={countryLoadError ? "Countries unavailable" : "Select your country"} />
                </SelectTrigger>
                <SelectContent className="max-h-72 border-line-strong bg-surface text-ink shadow-lg">
                  {countries.map((country) => (
                    <SelectItem
                      key={country.countryCode || country.name}
                      value={country.countryCode}
                      className="min-h-10 rounded-[4px] py-2 focus:bg-forest/10 focus:text-ink"
                    >
                      <span className="flex items-center gap-2.5">
                        {country.flagUrl ? (
                          <Image
                            src={country.flagUrl}
                            alt=""
                            aria-hidden="true"
                            width={24}
                            height={16}
                            unoptimized
                            loading="lazy"
                            className="h-4 w-6 rounded-[2px] border border-black/10 object-cover"
                          />
                        ) : (
                          <span aria-hidden="true" className="flex h-4 w-6 items-center justify-center text-sm">
                            {country.flag || "🌐"}
                          </span>
                        )}
                        <span>{country.name}</span>
                        {country.countryCode && (
                          <span className="text-xs text-muted-foreground">{country.countryCode}</span>
                        )}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.preferredLocale && <p id="country-error" className="text-[13px] text-destructive" role="alert">{errors.preferredLocale}</p>}
              {countryLoadError && <p className="text-[13px] text-destructive" role="alert">{countryLoadError}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phonenumber" className="text-sm font-semibold">
                Phone number
              </Label>
              <PhoneInput
                international
                defaultCountry="NG"
                countryCallingCodeEditable={false}
                value={formData.phonenumber || undefined}
                onChange={(value) => handleChange("phonenumber", value ?? "")}
                placeholder="801 234 5678"
                className="PhoneInput h-12 overflow-hidden rounded-[6px] border border-line-strong bg-surface px-3.5 text-[15px] transition-colors focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/25"
                countrySelectProps={{ "aria-label": "Country calling code" }}
                numberInputProps={{
                  id: "phonenumber",
                  name: "phonenumber",
                  autoComplete: "tel",
                  "aria-invalid": Boolean(errors.phonenumber),
                  "aria-describedby": errors.phonenumber ? "phonenumber-error" : undefined,
                  className: "PhoneInputInput h-full border-0 bg-transparent text-[15px] text-ink outline-none focus:ring-0",
                }}
              />
              {errors.phonenumber && (
                <p id="phonenumber-error" className="text-[13px] text-destructive" role="alert">
                  {errors.phonenumber}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-semibold">Password</Label>
                <Input id="password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={formData.password} onChange={(event) => handleChange("password", event.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby={`password-hint${errors.password ? " password-error" : ""}`} className="h-12 rounded-[6px] border-line-strong bg-surface px-3.5 text-[15px] focus-visible:border-forest focus-visible:ring-forest/25" />
                <p id="password-hint" className="text-[13px] leading-5 text-muted-foreground">Must be at least 8 characters.</p>
                {errors.password && <p id="password-error" className="text-[13px] text-destructive" role="alert">{errors.password}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-sm font-semibold">Confirm password</Label>
                <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Re-enter your password" value={formData.confirmPassword} onChange={(event) => handleChange("confirmPassword", event.target.value)} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "confirm-password-error" : undefined} className="h-12 rounded-[6px] border-line-strong bg-surface px-3.5 text-[15px] focus-visible:border-forest focus-visible:ring-forest/25" />
                {errors.confirmPassword && <p id="confirm-password-error" className="text-[13px] text-destructive" role="alert">{errors.confirmPassword}</p>}
              </div>
            </div>

            <fieldset className="min-w-0 border-0 p-0 pt-1" aria-describedby={errors.role ? "role-error" : "role-context"}>
              <legend className="mb-2.5 text-sm font-semibold">I want to</legend>
              <RadioGroup value={formData.role} onValueChange={(value) => {
                if (value === "client" || value === "photographer") handleChange("role", value);
              }} aria-label="Choose your account type" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Label htmlFor="role-client" className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-[6px] border px-3 text-sm font-medium leading-5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${formData.role === "client" ? "border-forest bg-accent text-accent-foreground" : "border-line-strong bg-surface text-ink hover:border-forest/60"}`}>
                  <RadioGroupItem id="role-client" value="client" className="border-line-strong text-forest" />
                  <Search className="size-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>Find and book a photographer</span>
                </Label>
                <Label htmlFor="role-photographer" className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-[6px] border px-3 text-sm font-medium leading-5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${formData.role === "photographer" ? "border-forest bg-accent text-accent-foreground" : "border-line-strong bg-surface text-ink hover:border-forest/60"}`}>
                  <RadioGroupItem id="role-photographer" value="photographer" className="border-line-strong text-forest" />
                  <Camera className="size-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>Build my photography business</span>
                </Label>
              </RadioGroup>
              {errors.role && <p id="role-error" className="mt-2 text-[13px] text-destructive" role="alert">{errors.role}</p>}
              <p id="role-context" className="mb-0 mt-2 text-[13px] leading-5 text-muted-foreground">{formData.role === "photographer" ? "Create your professional profile, showcase your work, and manage booking requests." : "Explore photographer portfolios and send booking requests for your projects."}</p>
            </fieldset>

            <Button type="submit" disabled={isLoading} className="mt-1 min-h-[50px] w-full rounded-[6px] px-5 text-[15px] font-semibold">
              {isLoading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
              {isLoading ? "Creating account…" : "Create account"}
            </Button>
            <p className="flex min-h-5 items-center gap-2 border-t border-line pt-3.5 text-[13px] leading-5 text-muted-foreground" aria-live="polite" role="status">
              {isLoading && <LoaderCircle className="size-3.5 animate-spin text-forest" aria-hidden="true" />}
              {isLoading ? "Creating your account…" : "Your account is created securely with your email and password."}
            </p>
          </form>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-5 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link href="/" aria-label="Shutterly home" className="inline-flex w-fit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"><ShutterlyLogo className="h-8 w-auto" /></Link>
          <span>© 2026 Shutterly</span>
        </div>
      </footer>
    </div>
  );
}
