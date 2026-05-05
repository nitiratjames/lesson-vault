import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { HeaderNav } from "./components/HeaderNav";
import { SearchPalette } from "./components/SearchPalette";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { LocaleSwitcher } from "./components/LocaleSwitcher";
import { readTheme } from "@/lib/theme/server";
import { readMessages } from "@/lib/i18n/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lesson Vault",
  description: "A living knowledge base for dev, AI, and ML lessons.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [theme, { locale, t }] = await Promise.all([readTheme(), readMessages()]);

  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <header className="border-b border-[color:var(--color-rule)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-4 px-6 py-5">
            <Link href="/" className="group flex items-baseline gap-3">
              <span className="font-display text-xl font-medium tracking-tight">
                {t.brand.name}
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-[color:var(--color-ink-faint)]">
                {t.brand.tagline}
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <HeaderNav t={t} />
              <SearchPalette t={t} />
              <LocaleSwitcher current={locale} t={t} />
              <ThemeSwitcher current={theme} t={t} />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
        <footer className="mt-24 border-t border-[color:var(--color-rule)]">
          <div className="mx-auto max-w-6xl px-6 py-6 font-mono text-xs text-[color:var(--color-ink-faint)]">
            {t.brand.footer}
          </div>
        </footer>
      </body>
    </html>
  );
}
