import type { Metadata } from "next";
import "./fonts.css";
import "./globals.css";
import { themeScript } from "@/lib/theme";
import { getBrand } from "@/lib/brand";
import { BrandProvider } from "@/lib/brand-react";
import { brandFile, logoMask } from "@/lib/brand-shared";

const TITLE = "NDS Technology | Digital Solutions";
const DESCRIPTION = "Technology, software and digital transformation solutions across Saudi Arabia and Egypt.";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand();
  const share = brand ? brandFile(`og-${brand.v}.png`) : null;
  return {
    ...(process.env.NEXT_PUBLIC_SITE_URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) } : {}),
    title: TITLE,
    description: DESCRIPTION,
    ...(brand
      ? {
          manifest: "/api/brand/manifest.webmanifest",
          icons: {
            icon: [
              { url: brandFile(`favicon-${brand.v}.ico`), sizes: "any" },
              { url: brandFile(`icon-${brand.v}-32.png`), type: "image/png", sizes: "32x32" },
              { url: brandFile(`icon-${brand.v}-96.png`), type: "image/png", sizes: "96x96" },
              { url: brandFile(`icon-${brand.v}-192.png`), type: "image/png", sizes: "192x192" }
            ],
            shortcut: brandFile(`favicon-${brand.v}.ico`),
            apple: [{ url: brandFile(`apple-${brand.v}.png`), sizes: "180x180", type: "image/png" }]
          }
        }
      : {}),
    openGraph: {
      type: "website",
      siteName: "NDS Technology",
      title: TITLE,
      description: DESCRIPTION,
      ...(share ? { images: [{ url: share, width: 1200, height: 630, alt: "NDS Technology" }] } : {})
    },
    twitter: {
      card: share ? "summary_large_image" : "summary",
      title: TITLE,
      description: DESCRIPTION,
      ...(share ? { images: [share] } : {})
    }
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const brand = await getBrand();

  // The shell is identical for every route so public pages can be generated once and cached; the
  // pre-paint script sets lang and dir from the path, and each page marks its own language on <main>.
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/manrope-latin-wght-normal.woff2" />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/fonts/alexandria-arabic-wght-normal.woff2" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {brand ? <style dangerouslySetInnerHTML={{ __html: `:root{--nds-logo-mask:url("${logoMask(brand)}")}` }} /> : null}
      </head>
      <body><BrandProvider brand={brand}>{children}</BrandProvider></body>
    </html>
  );
}
