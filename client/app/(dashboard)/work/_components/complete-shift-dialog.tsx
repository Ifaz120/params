"use client";

import { CheckCircle2, Clock3, Loader2 } from "lucide-react";

import { shiftEarnings, type WorkShift } from "@/lib/work";
import { useFormatters } from "@/hooks/useFormatters";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CompleteShiftDialogProps = {
  shift: WorkShift | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Which answer is being saved, so only that button shows a spinner.
  saving: "paid" | "owed" | null;
  onChoose: (paid: boolean) => void;
};

// Completing a shift asks one question: has the money arrived?
//   Yes     -> income is added to Balance now (the old behaviour).
//   Not yet -> the shift is done but owed; it waits in Balance under
//              "Owed to you" until it is marked as paid.
// Closing the dialog leaves the shift upcoming.
export default function CompleteShiftDialog({
  shift,
  open,
  onOpenChange,
  saving,
  onChoose,
}: CompleteShiftDialogProps) {
  const { formatMoney, formatWeekdayDate, formatHours } = useFormatters();
  const busy = saving !== null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        onOpenChange(next);
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!busy}
        onEscapeKeyDown={(event) => busy && event.preventDefault()}
        onPointerDownOutside={(event) => busy && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="pr-8 text-xl">
            Have you been paid for this shift?
          </DialogTitle>
          <DialogDescription>
            Many jobs pay weekly or every two weeks. If the money hasn&apos;t
            arrived yet, choose Not yet and it waits in Balance under Owed to
            you until payday.
          </DialogDescription>
        </DialogHeader>

        {shift && (
          <div className="flex items-start justify-between gap-3 rounded-2xl bg-base-200/70 px-4 py-3.5">
            <div className="min-w-0">
              <p className="font-medium [overflow-wrap:anywhere]">{shift.title}</p>
              <p className="mt-0.5 text-sm text-base-content/70">
                {formatWeekdayDate(shift.date)}
              </p>
              <p className="text-sm text-base-content/70 tabular-nums">
                {formatHours(shift.durationHours)} × {formatMoney(shift.hourlyRate)}/h
              </p>
            </div>
            <p className="text-right text-lg font-semibold tabular-nums [overflow-wrap:anywhere]">
              {formatMoney(shiftEarnings(shift))}
            </p>
          </div>
        )}

        <div className="mt-5 grid gap-3">
          <button
            type="button"
            onClick={() => onChoose(true)}
            disabled={busy}
            className="press flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving === "paid" ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} aria-hidden="true" />
            )}
            Yes, add to Balance
          </button>

          <button
            type="button"
            onClick={() => onChoose(false)}
            disabled={busy}
            className="press flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-500/10 px-4 text-sm font-semibold text-amber-800 ring-1 ring-amber-500/30 transition-colors hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:text-amber-300"
          >
            {saving === "owed" ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Clock3 size={17} aria-hidden="true" />
            )}
            Not yet, I&apos;m owed it
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
