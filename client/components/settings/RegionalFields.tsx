"use client";

import { useId, useMemo } from "react";
import { Field, Select } from "@/components/settings/formControls";
import {
  formatTimeIn,
  getCountryOptions,
  getCurrencyOptions,
  getTimezoneOptions,
  suggestCurrency,
} from "@/lib/profileOptions";

export type Regional = {
  country: string;
  currency: string;
  timezone: string;
};

type RegionalFieldsProps = {
  value: Regional;
  onChange: (next: Regional) => void;
  disabled?: boolean;
  // Shown under Currency when it is being changed away from a saved value.
  currencyWarning?: string;
};

// Country, currency and timezone. Choosing a country suggests its usual
// currency (unless the user already picked a different one by hand).
export default function RegionalFields({
  value,
  onChange,
  disabled,
  currencyWarning,
}: RegionalFieldsProps) {
  const id = useId();

  const countries = useMemo(() => getCountryOptions(), []);
  const currencies = useMemo(() => getCurrencyOptions(), []);
  const timezones = useMemo(() => getTimezoneOptions(), []);

  const handleCountry = (country: string) => {
    const previousSuggestion = suggestCurrency(value.country);
    const followsSuggestion = !value.currency || value.currency === previousSuggestion;

    onChange({
      ...value,
      country,
      currency: followsSuggestion ? suggestCurrency(country) : value.currency,
    });
  };

  const localTime = value.timezone ? formatTimeIn(value.timezone) : "";

  return (
    <div className="space-y-5">
      <Field label="Country" htmlFor={`${id}-country`}>
        <Select
          id={`${id}-country`}
          value={value.country}
          onChange={(event) => handleCountry(event.target.value)}
          options={countries}
          placeholder="Select your country"
          disabled={disabled}
        />
      </Field>

      <Field
        label="Currency"
        htmlFor={`${id}-currency`}
        hint={
          currencyWarning ??
          "Used to label your amounts. Nothing is ever converted."
        }
      >
        <Select
          id={`${id}-currency`}
          value={value.currency}
          onChange={(event) => onChange({ ...value, currency: event.target.value })}
          options={currencies}
          placeholder="Select a currency"
          disabled={disabled}
        />
      </Field>

      <Field
        label="Timezone"
        htmlFor={`${id}-timezone`}
        hint={localTime ? `Your time there right now: ${localTime}` : undefined}
      >
        <Select
          id={`${id}-timezone`}
          value={value.timezone}
          onChange={(event) => onChange({ ...value, timezone: event.target.value })}
          options={timezones}
          placeholder="Select a timezone"
          disabled={disabled}
        />
      </Field>
    </div>
  );
}
