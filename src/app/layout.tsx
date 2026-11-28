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
        <div aria-hidden className="bg-fx">
          <div className="blob left-[-10%] top-[-10%] h-[560px] w-[560px] bg-violet" />
          <div className="blob right-[-12%] top-[20%] h-[520px] w-[520px] bg-[#119c9a] [animation-delay:-7s]" />
          <div className="blob bottom-[-15%] left-[30%] h-[480px] w-[480px] bg-magenta opacity-25 [animation-delay:-14s]" />
          <div className="grid" />
        </div>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-white/10 text-sm text-zinc-500">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8">
            <span className="font-display font-bold text-ink">{APP_NAME}</span>
            <Link href="/free-tools" className="transition-colors duration-150 hover:text-ink">Free tools</Link>
            <Link href="/pricing" className="transition-colors duration-150 hover:text-ink">Pricing</Link>
            <Link href="/privacy" className="transition-colors duration-150 hover:text-ink">Privacy</Link>
            <Link href="/terms" className="transition-colors duration-150 hover:text-ink">Terms</Link>
            <span className="ml-auto">© {new Date().getFullYear()} {APP_NAME}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
