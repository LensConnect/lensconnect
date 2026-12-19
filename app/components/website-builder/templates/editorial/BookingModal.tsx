"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CalendarDays, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import type { PhotographerWebsiteData } from "../types";

type ServiceLocation = {
  id: string;
  city: string;
  region: string | null;
  timezone: string;
};

type BookingFields = {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceLocationId: string;
  startDate: string;
  startTime: string;
  durationHours: string;
  type: string;
  location: string;
  messages: string;
};

type BookingMode = "guest" | "account";

type BookingModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photographer: PhotographerWebsiteData;
};

const initialBooking: BookingFields = {
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  serviceLocationId: "",
  startDate: "",
  startTime: "",
  durationHours: "2",
  type: "",
  location: "",
  messages: "",
};

function isServiceLocationList(value: unknown): value is ServiceLocation[] {
  return Array.isArray(value) && value.every((location) =>
    typeof location === "object" &&
    location !== null &&
    "id" in location &&
    typeof location.id === "string" &&
    "city" in location &&
    typeof location.city === "string" &&
    "timezone" in location &&
    typeof location.timezone === "string",
  );
}

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function BookingModal({
  open,
  onOpenChange,
  photographer,
}: BookingModalProps) {
  const { user } = useAuth();
  const [locations, setLocations] = useState<ServiceLocation[]>([]);
  const [booking, setBooking] = useState(initialBooking);
  const [bookingMode, setBookingMode] = useState<BookingMode>("guest");
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open || !photographer.id) return;

    let active = true;
    setLoadingLocations(true);
    setError("");

    fetch(`/api/service-locations?photographerId=${encodeURIComponent(photographer.id)}`)
      .then(async (response) => {
        const data: unknown = await response.json();
        if (!response.ok || !isServiceLocationList(data)) {
          const message = typeof data === "object" && data !== null && "error" in data
            ? String(data.error)
            : "Could not load booking locations.";
          throw new Error(message);
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        setLocations(data);
        setBooking((current) => ({
          ...current,
          serviceLocationId: current.serviceLocationId || data[0]?.id || "",
        }));
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load booking locations.");
        }
      })
      .finally(() => {
        if (active) setLoadingLocations(false);
      });

    return () => {
      active = false;
    };
  }, [open, photographer.id]);

  useEffect(() => {
    if (user?.role === "client") {
      setBooking((current) => ({
        ...current,
        clientName: current.clientName || user.fullname || "",
        clientEmail: current.clientEmail || user.email || "",
        clientPhone: current.clientPhone || user.phoneNumber || "",
      }));
    }
  }, [user]);

  const updateField = (name: keyof BookingFields, value: string) => {
    setBooking((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!photographer.id) {
      setError("This photographer website is missing its booking profile.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photographerId: photographer.id,
          bookAsGuest: bookingMode === "guest",
          clientName: booking.clientName.trim(),
          clientEmail: booking.clientEmail.trim(),
          clientPhone: booking.clientPhone.trim(),
          serviceLocationId: booking.serviceLocationId,
          startDate: booking.startDate,
          startTime: booking.startTime,
          durationHours: Number(booking.durationHours),
          location: booking.location.trim(),
          type: booking.type,
          messages: booking.messages.trim(),
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("success" in result) ||
        result.success !== true
      ) {
        const message = typeof result === "object" && result !== null && "error" in result
          ? String(result.error)
          : "Could not send your booking request.";
        throw new Error(message);
      }

      setSuccess(true);
      setBooking(initialBooking);
      toast.success("Booking request sent.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not send your booking request.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedLocation = locations.find((location) => location.id === booking.serviceLocationId);
  const canBookWithAccount = user?.role === "client";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setSuccess(false);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="fixed inset-4 m-auto h-fit w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] max-w-xl translate-x-0 translate-y-0 overflow-y-auto rounded-none border-neutral-200 bg-[#f8f7f4] p-5 text-neutral-900 sm:p-7">
        {success ? (
          <div className="py-5 text-center">
            <p className="text-xs uppercase tracking-[0.24em] text-neutral-500">Request received</p>
            <DialogHeader className="mt-4">
              <DialogTitle className="font-serif text-3xl font-normal">Thank you for reaching out.</DialogTitle>
              <DialogDescription className="mt-2 text-sm leading-6 text-neutral-600">
                Your request has been sent to {photographer.name}. The photographer can use your contact details to follow up.
                You can make future requests as a guest or create an account whenever you choose.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="min-h-11 rounded-none bg-neutral-900 px-6 text-white hover:bg-neutral-700"
              >
                Close
              </Button>
              {bookingMode === "guest" && (
                <Button asChild type="button" variant="outline" className="min-h-11 rounded-none border-neutral-300">
                  <Link href="/signup?role=client">Create an account for future bookings</Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            <DialogHeader className="pr-8 text-left">
              <p className="text-xs uppercase tracking-[0.24em] text-neutral-500">Booking inquiry</p>
              <DialogTitle className="font-serif text-3xl font-normal tracking-tight">
                Request a session
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-neutral-600">
                Share a few details with {photographer.name}. This is a request, not a confirmed booking.
              </DialogDescription>
            </DialogHeader>

            {canBookWithAccount && (
              <fieldset className="grid gap-2 border-0 p-0 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-medium">How would you like to book?</legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 border border-neutral-300 bg-white px-3 text-sm">
                  <input
                    type="radio"
                    name="booking-mode"
                    value="guest"
                    checked={bookingMode === "guest"}
                    onChange={() => setBookingMode("guest")}
                  />
                  Continue as guest
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 border border-neutral-300 bg-white px-3 text-sm">
                  <input
                    type="radio"
                    name="booking-mode"
                    value="account"
                    checked={bookingMode === "account"}
                    onChange={() => setBookingMode("account")}
                  />
                  Use my client account
                </label>
              </fieldset>
            )}

            {loadingLocations ? (
              <p className="flex items-center gap-2 py-4 text-sm text-neutral-600" role="status">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Loading service locations…
              </p>
            ) : locations.length === 0 ? (
              <p className="border border-neutral-200 bg-white p-4 text-sm leading-6 text-neutral-700" role="alert">
                {error || "This photographer has not added a service location yet, so booking requests are unavailable."}
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium">
                    Your name
                    <input
                      required
                      maxLength={255}
                      autoComplete="name"
                      readOnly={bookingMode === "account" && Boolean(user?.fullname)}
                      value={booking.clientName}
                      onChange={(event) => updateField("clientName", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 read-only:bg-neutral-100"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Email address
                    <input
                      required
                      type="email"
                      maxLength={255}
                      autoComplete="email"
                      readOnly={bookingMode === "account" && Boolean(user?.email)}
                      value={booking.clientEmail}
                      onChange={(event) => updateField("clientEmail", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 read-only:bg-neutral-100"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium">
                    Phone number
                    <input
                      required
                      type="tel"
                      maxLength={20}
                      autoComplete="tel"
                      value={booking.clientPhone}
                      onChange={(event) => updateField("clientPhone", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Photographer location and time zone
                    <select
                      required
                      value={booking.serviceLocationId}
                      onChange={(event) => updateField("serviceLocationId", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    >
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.city}{location.region ? `, ${location.region}` : ""} · {location.timezone}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium">
                    Session date
                    <input
                      required
                      type="date"
                      min={localDateString(new Date())}
                      value={booking.startDate}
                      onChange={(event) => updateField("startDate", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Start time
                    <input
                      required
                      type="time"
                      value={booking.startTime}
                      onChange={(event) => updateField("startTime", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    />
                    {selectedLocation && (
                      <span className="block text-xs font-normal text-neutral-500">
                        Local time: {selectedLocation.timezone}
                      </span>
                    )}
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm font-medium">
                    Duration
                    <select
                      required
                      value={booking.durationHours}
                      onChange={(event) => updateField("durationHours", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((hours) => (
                        <option key={hours} value={hours}>
                          {hours} {hours === 1 ? "hour" : "hours"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Photography type
                    <select
                      required
                      value={booking.type}
                      onChange={(event) => updateField("type", event.target.value)}
                      className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                    >
                      <option value="" disabled>Select a specialty</option>
                      {(photographer.specialties?.length
                        ? photographer.specialties
                        : ["Portrait", "Event", "Studio", "Commercial"]
                      ).map((specialty) => (
                        <option key={specialty} value={specialty}>{specialty}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1.5 text-sm font-medium">
                  Shoot location
                  <input
                    required
                    maxLength={255}
                    value={booking.location}
                    onChange={(event) => updateField("location", event.target.value)}
                    placeholder="Studio, venue, or preferred location"
                    className="min-h-11 w-full border border-neutral-300 bg-white px-3 text-sm font-normal outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                  />
                </label>

                <label className="block space-y-1.5 text-sm font-medium">
                  Project details
                  <textarea
                    maxLength={255}
                    rows={3}
                    value={booking.messages}
                    onChange={(event) => updateField("messages", event.target.value)}
                    placeholder="Tell the photographer about your project or any special requests."
                    className="w-full resize-y border border-neutral-300 bg-white px-3 py-2 text-sm font-normal leading-6 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                  />
                  <span className="block text-right text-xs font-normal text-neutral-500">
                    {booking.messages.length}/255
                  </span>
                </label>

                {error && <p className="text-sm text-red-800" role="alert">{error}</p>}

                <Button
                  type="submit"
                  disabled={submitting || locations.length === 0}
                  className="min-h-12 w-full rounded-none bg-neutral-900 text-sm font-semibold text-white hover:bg-neutral-700"
                >
                  {submitting
                    ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    : <CalendarDays className="size-4" aria-hidden="true" />}
                  {submitting ? "Sending request…" : "Send booking request"}
                </Button>
                {!canBookWithAccount && (
                  <p className="text-center text-xs leading-5 text-neutral-500">
                    You can book without an account.{" "}
                    <Link href="/login" className="underline underline-offset-2">Already have an account? Sign in</Link>
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
