import type { ReactNode, SelectHTMLAttributes, InputHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import type { Option } from "@/lib/profileOptions";

// Form pieces shared by the welcome page and Settings. They use the theme
// tokens (base-*, base-content) so they look right in light and dark mode.

export const controlClass =
  "w-full min-h-12 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-base text-base-content placeholder:text-base-content/45 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
};

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-base-content/80">
        {label}
      </label>

      {children}

      {error ? (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-base-content/70">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: Option[];
  placeholder: string;
};

export function Select({ options, placeholder, className = "", ...props }: SelectProps) {
  return (
    <div className="relative">
      <select {...props} className={`${controlClass} appearance-none pr-10 ${className}`}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-base-content/50"
      />
    </div>
  );
}
