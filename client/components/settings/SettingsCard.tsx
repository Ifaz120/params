import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type SettingsCardProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  tone?: "default" | "danger";
  children: ReactNode;
};

// One titled card on the Settings page.
export default function SettingsCard({
  icon: Icon,
  title,
  description,
  tone = "default",
  children,
}: SettingsCardProps) {
  const danger = tone === "danger";

  return (
    <section
      className={`rounded-2xl border bg-base-100 p-4 sm:p-6 ${
        danger ? "border-error/30" : "border-base-300"
      }`}
    >
      <header className="mb-5 flex items-start gap-3">
        <div
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            danger ? "bg-error/10 text-error" : "bg-primary/10 text-primary"
          }`}
        >
          <Icon size={20} />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-semibold text-base-content">{title}</h2>
          {description && (
            <p className="mt-0.5 text-sm text-base-content/70">{description}</p>
          )}
        </div>
      </header>

      {children}
    </section>
  );
}

// The "Save changes" button used by the editable cards. Full width on phones.
export function SaveButton({
  disabled,
  isLoading,
}: {
  disabled: boolean;
  isLoading: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      className="press inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:[transform:none] sm:w-auto"
    >
      {isLoading ? "Saving…" : "Save changes"}
    </button>
  );
}
