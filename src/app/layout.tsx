import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "ZeroRisk Exchange (ZRX) — Paper trading arena",
    template: "%s · ZeroRisk Exchange",
  },
  description:
    "Multiplayer paper trading across NSE, BSE, NYSE and NASDAQ. Virtual cash, real markets, zero risk. Built for humans and agents.",
  applicationName: "ZeroRisk Exchange",
};

export const viewport: Viewport = {
  themeColor: "#04060a",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="noise flex min-h-full flex-col">{children}</body>
    </html>
  );
}
