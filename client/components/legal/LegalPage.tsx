import Link from "next/link";
import type { ReactNode } from "react";
import { Wallet } from "lucide-react";

// Shared shell for the public legal pages (privacy policy, terms).
// Server-rendered, no data loading, no login needed. Uses the theme tokens so
// it follows light and dark like the rest of the app.

export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-base-100 text-base-content">
      <header className="border-b border-base-300">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-content"
            >
              <Wallet size={19} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              params<span className="text-primary">.</span>
            </span>
          </Link>

          <nav aria-label="Legal pages" className="flex items-center gap-1 text-sm">
            <Link
              href="/privacy"
              className="flex min-h-11 items-center rounded-lg px-3 text-base-content/70 hover:text-base-content"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="flex min-h-11 items-center rounded-lg px-3 text-base-content/70 hover:text-base-content"
            >
              Terms
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 pb-16 sm:px-6 sm:py-12">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-base-content/70">Last updated: {updated}</p>
        <p className="mt-6 text-base leading-7 text-base-content/90">{intro}</p>
        <div className="mt-2">{children}</div>
      </main>
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-9">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-7 text-base-content/85">{children}</div>
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-base-content/40">{children}</ul>;
}
