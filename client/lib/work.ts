// Work shift types and helpers shared by the Work and Balance pages.

export type WorkShift = {
  _id: string;
  title: string;
  date: string;
  durationHours: number;
  hourlyRate: number;
  notes: string;
  status: "scheduled" | "completed";
  transactionId: string | null;
  completedAt: string | null;
  // true = paid (income is in Balance), false = completed but the money has
  // not arrived yet ("Owed to you"), null = scheduled, or a shift completed
  // before this existed (those were always paid on completion).
  paid?: boolean | null;
  paidAt?: string | null;
};

export type WorkShiftsResponse = {
  success: boolean;
  count: number;
  data: WorkShift[];
};

export type PayShiftsResponse = {
  success: boolean;
  message: string;
  data: { shifts: WorkShift[]; total: number };
};

// Only an explicit `false` means owed; see the `paid` comment above.
export const isOwed = (shift: WorkShift) =>
  shift.status === "completed" && shift.paid === false;

// Money has cents; hours x rate can pick up floating-point dust.
export const shiftEarnings = (shift: WorkShift) =>
  Math.round(shift.durationHours * shift.hourlyRate * 100) / 100;

export const owedText = "text-amber-700 dark:text-amber-400";
