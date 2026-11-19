"use client";

import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

import SegmentedControl from "@/components/ui/segmented-control";
import type { PeriodMode } from "@/lib/period";

const modeOptions: { value: PeriodMode; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "all", label: "All time" },
];

type PeriodBarProps = {
  mode: PeriodMode;
  onModeChange: (mode: PeriodMode) => void;
  // "This week", "Last week", "November 2026"...
  title: string;
  // "10 – 16 Nov". Empty in All time.
  subtitle: string;
  isCurrent: boolean;
  // Lower-case name of the current period for the jump button: "week" or "month".
  currentName: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onJumpToCurrent: () => void;
};

const arrowClasses =
  "press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/80 transition-colors hover:bg-base-200 disabled:pointer-events-none disabled:opacity-35";

// Week / Month / All time switch with previous and next arrows.
export default function PeriodBar({
  mode,
  onModeChange,
  title,
  subtitle,
  isCurrent,
  currentName,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onJumpToCurrent,
}: PeriodBarProps) {
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="Time period"
        options={modeOptions}
        value={mode}
        onChange={onModeChange}
      />

      {mode !== "all" && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label={`Previous ${currentName}`}
            className={arrowClasses}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 text-center" aria-live="polite">
            {isCurrent ? (
              <div className="min-h-11 py-0.5">
                <p className="truncate font-semibold leading-snug">{title}</p>
                <p className="truncate text-xs leading-snug text-base-content/70">{subtitle}</p>
              </div>
            ) : (
              <button
                type="button"
                onClick={onJumpToCurrent}
                aria-label={`${title}, ${subtitle}. Go back to this ${currentName}`}
                className="press mx-auto flex min-h-11 w-full min-w-0 flex-col items-center justify-center rounded-xl px-2 py-0.5 transition-colors hover:bg-base-200"
              >
                <span className="flex max-w-full items-center gap-1.5 font-semibold leading-snug">
                  <span className="truncate">{title}</span>
                  <RotateCcw size={13} className="shrink-0 text-primary" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate text-xs leading-snug text-base-content/70">
                  {subtitle}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label={`Next ${currentName}`}
            className={arrowClasses}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
