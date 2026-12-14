import type React from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { AuthProvider } from "@/lib/auth-context";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import { Suspense } from "react";
import "@uploadthing/react/styles.css"; 


const dmSans = localFont({
  src: [
    { path: "../public/fonts/DM-Sans-400.ttf", weight: "400" },
    { path: "../public/fonts/DM-Sans-500.ttf", weight: "500" },
    { path: "../public/fonts/DM-Sans-600.ttf", weight: "600" },
    { path: "../public/fonts/DM-Sans-700.ttf", weight: "700" },
  ],
  variable: "--font-dm-sans",
  display: "swap",
});

const newsreader = localFont({
  src: [
    { path: "../public/fonts/Newsreader-400.ttf", weight: "400" },
    { path: "../public/fonts/Newsreader-500.ttf", weight: "500" },
    { path: "../public/fonts/Newsreader-600.ttf", weight: "600" },
  ],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LensConnect - Connect with Professional Photographers. Making hiring a photographer in Nigeria dramatically easier and safer.",
  description:
    "Book professional photographers for events, portraits, products, and real estate",
  generator: "v0.app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${newsreader.variable} font-sans antialiased`} suppressHydrationWarning>
        <Providers>
          <Suspense fallback={<div>Loading...</div>}>
            <AuthProvider>{children}</AuthProvider>
          </Suspense>
          <Toaster richColors position="top-right" />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
