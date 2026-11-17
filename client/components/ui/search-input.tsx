"use client";

import { Search, X } from "lucide-react";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
};

export default function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  label,
}: SearchInputProps) {
  return (
    <div className="flex min-h-11 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <Search size={16} className="shrink-0 text-base-content/50" aria-hidden="true" />

      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-base-content outline-none placeholder:text-base-content/45 [&::-webkit-search-cancel-button]:hidden"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="press -mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base-content/50 hover:text-base-content"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
