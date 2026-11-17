import { ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type DisclosureProps = {
  question: string;
  // Optional: a leading icon and a one-line summary under the title.
  icon?: LucideIcon;
  summary?: string;
  children: ReactNode;
};

// One question that opens to show its answer. Uses the native <details>
// element, so it works with the keyboard and screen readers and needs no
// JavaScript. Put several inside a `divide-y` list.
export default function Disclosure({
  question,
  icon: Icon,
  summary,
  children,
}: DisclosureProps) {
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
        {Icon && (
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
          >
            <Icon size={18} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          {question}
          {summary && (
            <span className="mt-0.5 block text-xs font-normal text-base-content/70">
              {summary}
            </span>
          )}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="shrink-0 text-base-content/60 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>

      <div className="space-y-2 px-4 pb-4 text-sm leading-relaxed text-base-content/70">
        {children}
      </div>
    </details>
  );
}
