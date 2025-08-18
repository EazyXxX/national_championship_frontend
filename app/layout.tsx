import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/shared/config/globals.css";
import { Providers } from "@/app/Providers";
import Header from "@/widgets/Header";
import Footer from "@/widgets/Footer";
import { Toaster } from "@/shared/ui/sonner";
import { MePrefetcher } from "@/shared/components/MePrefetcher";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <MePrefetcher />
          <Header />
          <div className="min-h-screen">{children}</div>
          <Footer />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
