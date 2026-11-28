import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${APP_NAME} – Winning ads & viral videos into creative briefs`, template: `%s · ${APP_NAME}` },
  description: TAGLINE,
  openGraph: { title: APP_NAME, description: TAGLINE, type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${grotesk.variable} flex min-h-screen flex-col bg-paper font-sans text-zinc-900 antialiased`}>
        <div className="flex-1">{children}</div>
        <footer className="bg-ink text-sm text-zinc-400">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8">
            <span className="font-display font-bold text-white">{APP_NAME}</span>
            <Link href="/free-tools" className="hover:text-white">Free tools</Link>
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <span className="ml-auto">© {new Date().getFullYear()} {APP_NAME}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
