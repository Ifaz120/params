"use client";

import { useState } from "react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import {
  shiftEarnings,
  type PayShiftsResponse,
  type WorkShift,
} from "@/lib/work";
import { useFormatters } from "@/hooks/useFormatters";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { skipKeyboardFocusOnTouch } from "@/components/ui/dialog-focus";
import { inputClasses } from "@/components/ui/field-styles";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";

type PayShiftsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The owed shifts being paid (one, a selection, or all of them).
  shifts: WorkShift[];
  // Called after the server accepted the payment; the dialog closes itself.
  onPaid: (result: PayShiftsResponse["data"]) => void | Promise<void>;
};

// The shared input look, minus its full width: here the amount sits beside
// the shift's name and must stay narrow.
const amountInputClasses = inputClasses.replace("w-full ", "");

export const payDescription = (count: number) =>
  count === 1
    ? "Check the amount you received. It is added to your balance as income."
    : `Check what you received for each of these ${count} shifts. Each one is added to your balance as its own income.`;

const hasAtMostTwoDecimals = (n: number) =>
  Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

// "Mark as paid": the payday step for shifts that were completed as "Not yet".
// One payday usually covers several shifts, so it takes a list. Each shift
// keeps its own income entry (ADR 0003); the amount starts at hours x rate
// and can be changed (tax, tips, a correction). Shared by Work and Balance.
export default function PayShiftsDialog({
  open,
  onOpenChange,
  shifts,
  onPaid,
}: PayShiftsDialogProps) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        onOpenChange(next);
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!saving}
        onOpenAutoFocus={skipKeyboardFocusOnTouch}
      >
        {/* Mounted only while open, so every opening starts with fresh amounts. */}
        <PayShiftsForm
          shifts={shifts}
          saving={saving}
          setSaving={setSaving}
          onCancel={() => onOpenChange(false)}
          onPaid={async (result) => {
            onOpenChange(false);
            await onPaid(result);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

type PayShiftsFormProps = {
  shifts: WorkShift[];
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onCancel: () => void;
  onPaid: (result: PayShiftsResponse["data"]) => Promise<void>;
  // The Balance sheet shows its own title bar, and its secondary button
  // goes back a step instead of cancelling.
  hideHeader?: boolean;
  cancelLabel?: string;
  // Extra classes for the button row (the sheet pins it to the bottom).
  footerClassName?: string;
};

// The payment day, one amount per shift and the total. Used by the dialog
// above (Work) and as the second step of Balance's "Owed to you" sheet.
export function PayShiftsForm({
  shifts,
  saving,
  setSaving,
  onCancel,
  onPaid,
  hideHeader = false,
  cancelLabel = "Cancel",
  footerClassName = "",
}: PayShiftsFormProps) {
  const { formatMoney, formatWeekdayDate, formatHours, todayKey, currency } =
    useFormatters();

  const [paidOn, setPaidOn] = useState(() => todayKey());
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(shifts.map((shift) => [shift._id, String(shiftEarnings(shift))]))
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const single = shifts.length === 1;

  const total =
    Math.round(
      shifts.reduce((sum, shift) => {
        const value = Number(amounts[shift._id]);
        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
      }, 0) * 100
    ) / 100;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};

    for (const shift of shifts) {
      const value = Number(amounts[shift._id]);
      if (amounts[shift._id]?.trim() === "" || !Number.isFinite(value) || value <= 0) {
        nextErrors[shift._id] = "Enter an amount greater than 0.";
      } else if (!hasAtMostTwoDecimals(value)) {
        nextErrors[shift._id] = "Use at most two decimal places.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setSaving(true);

      const response = await apiRequest<PayShiftsResponse>("/work-shifts/pay", {
        method: "POST",
        body: JSON.stringify({
          paidOn,
          payments: shifts.map((shift) => ({
            shiftId: shift._id,
            amount: Number(amounts[shift._id]),
          })),
        }),
      });

      notify.success(
        `${response.message} ${formatMoney(response.data.total)} added to your balance.`
      );

      await onPaid(response.data);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't mark these shifts as paid."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {!hideHeader && (
        <DialogHeader>
          <DialogTitle className="text-xl">Mark as paid</DialogTitle>
          <DialogDescription>{payDescription(shifts.length)}</DialogDescription>
        </DialogHeader>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormField
          label="Paid on"
          htmlFor="pay-date"
          required
          hint="The income is dated on this day."
        >
          <input
            id="pay-date"
            type="date"
            required
            value={paidOn}
            onChange={(event) => setPaidOn(event.target.value)}
            className={inputClasses}
          />
        </FormField>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-base-content/80">
            {single ? `Amount received (${currency})` : `Amounts received (${currency})`}
          </legend>

          <ul className="divide-y divide-base-300 overflow-hidden rounded-xl border border-base-300">
            {shifts.map((shift) => {
              const expected = shiftEarnings(shift);
              const inputId = `pay-amount-${shift._id}`;
              const error = errors[shift._id];

              return (
                <li key={shift._id} className="flex items-start gap-3 px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={inputId}
                      className="block font-medium leading-snug [overflow-wrap:anywhere]"
                    >
                      {shift.title}
                    </label>
                    <p className="mt-0.5 text-sm text-base-content/70">
                      {formatWeekdayDate(shift.date)}
                    </p>
                    <p className="text-xs text-base-content/70 tabular-nums">
                      {formatHours(shift.durationHours)} × {formatMoney(shift.hourlyRate)}/h
                      {" = "}
                      {formatMoney(expected)}
                    </p>
                    {error && (
                      <p role="alert" className="mt-1 text-xs text-error">
                        {error}
                      </p>
                    )}
                  </div>

                  <input
                    id={inputId}
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    required
                    aria-invalid={error ? true : undefined}
                    value={amounts[shift._id] ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      setAmounts((previous) => ({ ...previous, [shift._id]: value }));
                      if (error) {
                        setErrors((previous) => {
                          const next = { ...previous };
                          delete next[shift._id];
                          return next;
                        });
                      }
                    }}
                    className={`${amountInputClasses} w-32 shrink-0 px-3 text-right font-semibold tabular-nums ${
                      error ? "border-error focus:border-error focus:ring-error/15" : ""
                    }`}
                  />
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl bg-emerald-500/10 px-4 py-3">
          <p className="text-sm text-base-content/80">Adds to your balance</p>
          <p className="text-xl font-semibold tabular-nums text-emerald-700 [overflow-wrap:anywhere] dark:text-emerald-300">
            {formatMoney(total)}
          </p>
        </div>

        <DialogFooter className={`mt-2 ${footerClassName}`}>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="press min-h-12 rounded-xl border border-base-300 px-5 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <SubmitButton
            isLoading={saving}
            loadingText="Saving…"
            className="min-h-12 flex-1"
          >
            {single ? "Mark as paid" : `Mark ${shifts.length} as paid`}
          </SubmitButton>
        </DialogFooter>
      </form>
    </>
  );
}
