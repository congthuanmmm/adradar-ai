import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${APP_NAME} – Winning ads & viral videos into creative briefs`, template: `%s · ${APP_NAME}` },
  description: TAGLINE,
  openGraph: { title: APP_NAME, description: TAGLINE, type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased`}>
        {children}
        <footer className="mx-auto max-w-7xl px-4 py-8 text-xs text-zinc-400">
          © {new Date().getFullYear()} {APP_NAME} · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
        </footer>
      </body>
    </html>
  );
}
