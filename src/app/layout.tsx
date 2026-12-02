import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Loudd",
  description: "Media platform — content, PR, and distribution",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="border-b border-ink-mute/20 bg-paper">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-semibold text-lg tracking-tight">
              Loudd
            </Link>
            <nav className="flex items-center gap-5 text-sm text-ink-soft">
              <Link href="/inbox" className="hover:text-ink">Inbox</Link>
              <Link href="/studio" className="hover:text-ink">Studio</Link>
              <Link href="/calendar" className="hover:text-ink">Calendar</Link>
              <Link href="/briefs" className="hover:text-ink">Briefs</Link>
              <Link href="/analytics" className="hover:text-ink">Analytics</Link>
              <Link href="/bibles" className="hover:text-ink">Bibles</Link>
              <Link href="/manager" className="hover:text-ink">Manager</Link>
              <Link href="/ops" className="hover:text-ink">Ops</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">{children}</main>
        <footer className="border-t border-ink-mute/20 bg-paper">
          <div className="max-w-6xl mx-auto px-6 py-3 text-xs text-ink-mute">
            Loudd · open-source AI content studio ·{" "}
            <a href="https://github.com/prashant-reach/loudd" className="hover:text-ink underline">
              GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
