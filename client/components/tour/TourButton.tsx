"use client";

import { CircleHelp } from "lucide-react";
import { TOURS, type TourName } from "@/lib/tours";

// The small "?" next to a page title. Tapping it runs that page's tour again.
// Pair it with `usePageTour`: <TourButton tour="balance" onStart={start} />
export default function TourButton({
  tour,
  onStart,
}: {
  tour: TourName;
  onStart: () => void;
}) {
  const definition = TOURS[tour];
  if (!definition) return null;

  return (
    <button
      type="button"
      onClick={onStart}
      aria-label={`Take a tour of ${definition.label}`}
      title={`Take a tour of ${definition.label}`}
      className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content"
    >
      <CircleHelp size={18} aria-hidden="true" />
    </button>
  );
}
