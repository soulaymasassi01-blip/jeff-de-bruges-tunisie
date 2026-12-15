import type { Metadata, Viewport } from "next";
import { Jost, Playfair_Display } from "next/font/google";
import "./globals.css";
import { defaultLocale, dir } from "@/i18n/config";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", weight: ["400", "500", "600"], style: ["normal", "italic"] });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap", weight: ["300", "400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = { themeColor: "#441003", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} dir={dir(defaultLocale)} className={`${playfair.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  );
}
