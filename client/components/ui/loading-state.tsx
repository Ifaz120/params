
import { Loader2 } from "lucide-react";

type LoadingStateProps = {
  message?: string;
  fullPage?: boolean;
};

export default function LoadingState({
  message = "Loading...",
  fullPage = false,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-base-content/60 ${
        fullPage ? "min-h-[60vh]" : "min-h-[200px] w-full"
      }`}
    >
      <Loader2
        size={28}
        className="animate-spin text-primary"
        aria-hidden="true"
      />

      <p className="text-sm">{message}</p>
      <span className="sr-only">Please wait</span>
    </div>
  );
}
