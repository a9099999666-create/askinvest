import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import { BRAND_NAME, BRAND_SLOGAN } from "@/lib/brand";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

const display = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: `${BRAND_SLOGAN}. Услуги для бизнеса и коммерческая недвижимость.`,
  icons: { icon: "/brand/mosstolica-logo.webp" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className={`${manrope.variable} ${display.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
