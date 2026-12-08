import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import { APP_NAME, INDEXABLE, SITE_URL, TAGLINE } from "@/lib/site";
import { ORG_LD, WEBSITE_LD, ldJson, ogImage } from "@/lib/seo";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${APP_NAME} – Winning ads & viral videos into creative briefs`, template: `%s · ${APP_NAME}` },
  description: TAGLINE,
  applicationName: APP_NAME,
  alternates: { canonical: "/" },
  openGraph: { title: APP_NAME, description: TAGLINE, type: "website", siteName: APP_NAME, locale: "en_US", images: [{ url: ogImage("Winning ads & viral videos into creative briefs"), width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  robots: { index: INDEXABLE, follow: INDEXABLE, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([ORG_LD, WEBSITE_LD]) }} />
        {process.env.NEXT_PUBLIC_AFFITOR_PROGRAM_ID && (
          <script async src="https://api.affitor.com/js/affitor-tracker.js" data-affitor-program-id={process.env.NEXT_PUBLIC_AFFITOR_PROGRAM_ID} data-affitor-debug="false" />
        )}
      </head>
      <body className={`${geist.variable} ${geistMono.variable} ${serif.variable} flex min-h-screen flex-col bg-paper font-sans text-zinc-900 antialiased`}>
        <div aria-hidden className="bg-fx">
          <div className="blob left-[-10%] top-[-10%] h-[560px] w-[560px] bg-violet" />
          <div className="blob right-[-12%] top-[20%] h-[520px] w-[520px] bg-[#119c9a] [animation-delay:-7s]" />
          <div className="blob bottom-[-15%] left-[30%] h-[480px] w-[480px] bg-magenta opacity-25 [animation-delay:-14s]" />
          <div className="grid" />
        </div>
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
