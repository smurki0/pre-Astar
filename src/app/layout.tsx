import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSiteOrigin, getSeoSettings, isLocalOrigin } from "@/lib/seo";
import Script from "next/script";

// Google Analytics (GA4). Rendered here in the root layout so EVERY visitor
// loads it on first paint. (The old client Analytics component fetched the id
// from /api/admin/settings, an admin-only endpoint, so it silently failed for
// normal customers and analytics never fired.)
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-F5PMYV91Z9";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/estar/ThemeProvider";
import { I18nProvider as LanguageProvider } from "@/lib/i18n";
import { CartDrawer } from "@/components/estar/CartDrawer";
import { Analytics as CustomAnalytics } from "@/components/estar/Analytics";
import { SEOHead } from "@/components/estar/SEOHead";
import { MaintenanceChecker } from "@/components/estar/MaintenanceChecker";
import { SiteSettingsProvider } from "@/hooks/useSiteSettings";
import { WhatsAppSettingsProvider } from "@/hooks/useWhatsAppSettings";
import { WhatsAppButton } from "@/components/estar/WhatsAppButton";
import { FaviconManager } from "@/components/estar/FaviconManager";
import SessionProvider from "@/components/estar/SessionProvider";
import { Analytics } from "@vercel/analytics/next"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const GOOGLE_SITE_VERIFICATION =
  "9d5JpUKdKQOg0R89aT6hLsMkeH6R8qquiBykRdlEQY4";

const baseMetadata: Metadata = {
  title: {
    default: "Astar | استآر - أزياء محتشمة عصرية",
    template: "%s | Astar استآر"
  },
  description: "اكتشفي أحدث تشكيلة من الملابس المحتشمة والحجابات العصرية. عباءات، فساتين، بلوزات بأعلى جودة وأفضل الأسعار. شحن سريع لجميع أنحاء مصر والخليج.",
  keywords: ["عبايات", "حجاب", "ملابس محتشمة", "فساتين", "أزياء إسلامية", "modest fashion", "hijab", "abayas", "استآر", "Astar"],
  authors: [{ name: "Astar Team" }],
  creator: "Astar",
  publisher: "Astar",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Astar | استآر - أزياء محتشمة عصرية",
    description: "اكتشفي أحدث تشكيلة من الملابس المحتشمة والحجابات العصرية",
    url: "https://astar.com",
    siteName: "Astar",
    type: "website",
    locale: "ar_EG",
    alternateLocale: ["en_US", "ar_SA"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Astar | استآر - أزياء محتشمة",
    description: "اكتشفي أحدث تشكيلة من الملابس المحتشمة والحجابات العصرية",
    creator: "@astar_fashion",
  },
  verification: {
    google: GOOGLE_SITE_VERIFICATION,
  },
  alternates: {
    canonical: "https://astar.com",
    languages: {
      "ar": "https://astar.com",
      "en": "https://astar.com/en",
    },
  },
  category: "Fashion & Clothing",
  classification: "E-Commerce - Modest Fashion",
};

// The favicon is managed from Admin > Settings and stored in the `site_favicon`
// setting. Read it on the server so the <link rel="icon"> that Next.js renders
// into <head> already points at the admin's favicon on first paint of EVERY
// page (fixes "old favicon still shows after refresh"). The `?v=` token is the
// setting's updatedAt timestamp: it changes ONLY when the favicon changes, so
// the browser reloads the icon immediately after a save yet keeps caching it the
// rest of the time (professional cache-busting, no perf hit).
const DEFAULT_FAVICON = "/favicon.svg";

// Pages are cached for 5 minutes instead of being forced dynamic on every
// request. A forced-dynamic layout streamed product pages after the shell, so
// their text landed in a hidden div that only JavaScript could place. Caching
// lets the full HTML be sent at once, which crawlers can read without running
// scripts. Admin SEO/settings changes still show up within 5 minutes.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  let favicon = DEFAULT_FAVICON;
  let version = "";

  try {
    const row = await db.setting.findUnique({ where: { key: "site_favicon" } });
    if (row?.value?.trim()) {
      favicon = row.value.trim();
      version = String(row.updatedAt.getTime());
    }
  } catch {
    // DB unavailable (e.g. build time) -> fall back to the bundled default.
  }

  const href =
    favicon.includes("?") || !version ? favicon : `${favicon}?v=${version}`;

  // Pull the admin-managed SEO settings and the real site origin so everything
  // the admin edits in Settings -> SEO actually reaches crawlers/social cards.
  // (Before this, those values only rendered as client-side <body> meta tags,
  //  which most crawlers and social scrapers never see.)
  const [s, origin] = await Promise.all([getSeoSettings(), getSiteOrigin()]);

  const pick = (v?: string) => (v && v.trim() ? v.trim() : undefined);

  const title = pick(s.seo_title) || (baseMetadata.title as { default: string })?.default;
  const description = pick(s.seo_description) || (baseMetadata.description as string);
  const keywords = pick(s.seo_keywords)
    ? s.seo_keywords.split(",").map((k) => k.trim()).filter(Boolean)
    : (baseMetadata.keywords as string[]);
  const ogImage = pick(s.og_image) || pick(s.twitter_image) || pick(s.business_logo);
  const canonicalSetting = pick(s.canonical_url);
  // Never publish a localhost canonical: it makes Google drop every page.
  const canonical =
    canonicalSetting && !isLocalOrigin(canonicalSetting) ? canonicalSetting : origin;

  const robotsIndex = (s.robots_index || "index, follow").includes("noindex")
    ? { index: false, follow: false }
    : { index: true, follow: true };

  return {
    ...baseMetadata,
    metadataBase: new URL(origin),
    title: pick(s.seo_title) ? s.seo_title : baseMetadata.title,
    description,
    keywords,
    robots: {
      ...robotsIndex,
      googleBot: { ...robotsIndex, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    alternates: { canonical },
    openGraph: {
      ...baseMetadata.openGraph,
      title: pick(s.og_title) || title,
      description: pick(s.og_description) || description,
      url: canonical,
      type: (pick(s.og_type) as "website") || "website",
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] } : {}),
    },
    twitter: {
      ...baseMetadata.twitter,
      card: (pick(s.twitter_card) as "summary_large_image") || "summary_large_image",
      site: pick(s.twitter_site),
      title: pick(s.twitter_title) || title,
      description: pick(s.twitter_description) || description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    verification: {
      google: pick(s.google_site_verification) || GOOGLE_SITE_VERIFICATION,
      yandex: pick(s.yandex_verification),
      other: pick(s.bing_webmaster_verification)
        ? { "msvalidate.01": s.bing_webmaster_verification }
        : undefined,
    },
    icons: {
      icon: href,
      shortcut: href,
      apple: href,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&family=Noto+Sans+Arabic:wght@300;400;500;600;700&family=Tajawal:wght@300;400;500;700&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        {/* Google Analytics (gtag.js) */}
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga-gtag" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <SEOHead />
            <CustomAnalytics />
            <SiteSettingsProvider>
              <FaviconManager />
              <WhatsAppSettingsProvider>
                <SessionProvider refetchInterval={0} refetchOnWindowFocus>
                  <MaintenanceChecker>
                    {children}
                  <Toaster />


                  </MaintenanceChecker>
                </SessionProvider>
                {/* Floating WhatsApp chat button - fully managed from Admin > WhatsApp.
                    Self-hides on the admin dashboard and per the admin's visibility rules. */}
                <WhatsAppButton />
              </WhatsAppSettingsProvider>
            </SiteSettingsProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

