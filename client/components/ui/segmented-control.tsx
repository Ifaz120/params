"use client";

type Option<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  // Optional per-option colour classes for the selected state.
  activeClassName?: Partial<Record<T, string>>;
  // Tighter padding and 13px (0.8125rem) text, for rows with four or more options on a phone.
  dense?: boolean;
};

// A row of mutually exclusive choices (filters, income/expense, and similar).
export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  activeClassName,
  dense = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-base-200 p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`press min-h-10 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              dense ? "px-1.5 text-[0.8125rem] sm:px-3 sm:text-sm" : "px-3 text-sm"
            } ${
              selected
                ? (activeClassName?.[option.value] ??
                  "bg-base-100 text-base-content shadow-sm")
                : "text-base-content/60 hover:text-base-content"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
