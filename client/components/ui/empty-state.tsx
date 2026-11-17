
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
};

export default function EmptyState({
  title = "Nothing here yet",
  description = "There is no data to display right now.",
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-base-300 px-6 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon ?? <Inbox size={24} />}
      </div>

      <h3 className="text-base font-semibold text-base-content">{title}</h3>

      <p className="mt-1 max-w-sm text-sm leading-relaxed text-base-content/60">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
