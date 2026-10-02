import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Oswald } from "next/font/google";
import "@/shared/config/globals.css";
import { Providers } from "@/app/Providers";
import { Toaster } from "@/shared/ui/sonner";
import { ScrollToTop } from "@/shared/ui/scroll-to-top";
import { NavigationVeilGate } from "@/shared/ui/navigation-veil-gate";
import { SessionEndedBanner } from "@/shared/ui/session-ended-banner";
import { MePrefetcher } from "@/features/auth";
import { CookieConsentBanner } from "@/widgets/LegalConsent";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fightDisplay = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Chrome default. Yandex otherwise resizes layout and lifts `position: fixed` sheets.
  interactiveWidget: "resizes-visual",
};

export const metadata: Metadata = {
  title: "National Championship",
  description: "National Championship web app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${fightDisplay.variable} antialiased`}
        suppressHydrationWarning
      >
        <Providers>
          <MePrefetcher />
          <ScrollToTop />
          <NavigationVeilGate />
          {children}
          <SessionEndedBanner />
          <CookieConsentBanner />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
