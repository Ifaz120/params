
import { AlertCircle, RefreshCw } from "lucide-react";

type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryText?: string;
};

export default function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load the data. Please try again.",
  onRetry,
  retryText = "Try again",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-2xl border border-red-500/10 bg-red-500/[0.03] px-6 py-10 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-error">
        <AlertCircle size={24} />
      </div>

      <h3 className="text-base font-semibold text-base-content">{title}</h3>

      <p className="mt-1 max-w-sm text-sm leading-relaxed text-base-content/60">
        {description}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-content transition hover:opacity-90 press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
        >
          <RefreshCw size={15} />
          {retryText}
        </button>
      )}
    </div>
  );
}
