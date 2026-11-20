import Link from "next/link";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckSquare,
  CircleHelp,
  GraduationCap,
  House,
  LifeBuoy,
  Mail,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import Disclosure from "@/components/ui/disclosure";
import PageHeader from "@/components/ui/page-header";
import { SUPPORT_EMAIL } from "@/lib/support";

import { faqs, fixes, guides, quickStart, sections, tours } from "./_content";

const guideIcons: Record<string, LucideIcon> = {
  home: House,
  study: GraduationCap,
  tasks: CheckSquare,
  balance: Wallet,
  calendar: CalendarDays,
  work: BriefcaseBusiness,
  settings: Settings,
};

// Static page: no data to load, so it renders on the server.
export const metadata = { title: "Help & support · Params" };

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} id={id} className="scroll-mt-20 lg:scroll-mt-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      {description && (
        <p className="mt-0.5 text-sm text-base-content/70">{description}</p>
      )}
      <div className="mt-3">{children}</div>
    </section>
  );
}

const listCard =
  "divide-y divide-base-300 overflow-hidden rounded-2xl border border-base-300 bg-base-100";

export default function HelpPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 text-base-content">
      <div className="space-y-5">
        <PageHeader title="Help & support" />

        {/* The one bold element: a friendly start with jump links */}
        <section
          aria-label="Find help"
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15"
            >
              <LifeBuoy size={22} />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-tight tracking-tight">
                How can we help?
              </p>
              <p className="mt-0.5 text-sm text-primary-content/90">
                Guides for every page, fixes for common problems and answers
                about your data.
              </p>
            </div>
          </div>

          <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="press flex min-h-11 items-center rounded-xl bg-white/15 px-4 text-sm font-medium transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {section.label}
              </a>
            ))}
          </nav>
        </section>
      </div>

      <Section id="start" title="Get started" description="Three steps to make Params useful.">
        <ol className="space-y-3">
          {quickStart.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-3 rounded-2xl border border-base-300 bg-base-100 p-4"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{step.title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-base-content/70">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="guides" title="Guides" description="What each page is for and how to use it.">
        <div className={listCard}>
          {guides.map((guide) => (
            <Disclosure
              key={guide.id}
              question={guide.title}
              summary={guide.summary}
              icon={guideIcons[guide.id]}
            >
              <ul className="list-disc space-y-1.5 pl-5 marker:text-base-content/40">
                {guide.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
              <Link
                href={guide.href}
                className="press mt-2 inline-flex min-h-11 items-center rounded-xl border border-base-300 px-4 text-sm font-medium text-base-content transition-colors hover:bg-base-200"
              >
                Open {guide.title}
              </Link>
            </Disclosure>
          ))}
        </div>
      </Section>

      <Section
        id="tours"
        title="Tours"
        description="A short walk through a page. Pick one to open that page and start it."
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tours.map((tour) => (
            <Link
              key={tour.id}
              href={tour.href}
              className="press flex min-h-11 items-center justify-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 text-sm font-medium transition-colors hover:bg-base-200"
            >
              <CircleHelp size={16} aria-hidden="true" className="text-primary" />
              {tour.label} tour
            </Link>
          ))}
        </div>
      </Section>

      <Section id="fixes" title="Fixes" description="Something not working? Start here.">
        <div className={listCard}>
          {fixes.map((item) => (
            <Disclosure key={item.q} question={item.q}>
              {item.a.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </Disclosure>
          ))}
        </div>
      </Section>

      <Section id="faq" title="Questions" description="About your data and your account.">
        <div className={listCard}>
          {faqs.map((item) => (
            <Disclosure key={item.q} question={item.q}>
              {item.a.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </Disclosure>
          ))}
        </div>
      </Section>

      <Section id="contact" title="Still stuck?">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            >
              <Mail size={20} />
            </span>

            <div className="min-w-0">
              <h3 className="text-base font-semibold">Contact us</h3>

              {SUPPORT_EMAIL ? (
                <>
                  <p className="mt-0.5 text-sm leading-relaxed text-base-content/70">
                    Send us a message and we will reply by email. Tell us which
                    page you were on, what you tapped, and what you expected to
                    happen. A screenshot helps. Please do not send passwords.
                  </p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Params help")}`}
                    className="press mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90 sm:w-auto"
                  >
                    Email support
                  </a>
                </>
              ) : (
                <p className="mt-0.5 text-sm leading-relaxed text-base-content/70">
                  A contact address is coming soon. Until then, the guides and
                  fixes above cover the most common questions.
                </p>
              )}
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
