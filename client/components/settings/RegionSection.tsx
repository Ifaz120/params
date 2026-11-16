"use client";

import { useState, type FormEvent } from "react";
import { Globe2 } from "lucide-react";
import { useAuth, type User } from "@/app/context/AuthContext";
import RegionalFields, { type Regional } from "@/components/settings/RegionalFields";
import SettingsCard, { SaveButton } from "@/components/settings/SettingsCard";
import { updateProfile, type ProfileUpdate } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { detectDefaults } from "@/lib/profileOptions";

const KEYS = ["country", "currency", "timezone"] as const;

// Country, currency and timezone. People who have not chosen yet start from
// the browser's guess, which is only saved when they press Save.
export default function RegionSection({ user }: { user: User }) {
  const { setUser } = useAuth();

  const [regional, setRegional] = useState<Regional>(() => {
    const guess = detectDefaults();
    return {
      country: user.country || guess.country,
      currency: user.currency || guess.currency,
      timezone: user.timezone || guess.timezone,
    };
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Only fields that have a value and differ from what is saved are sent.
  const changes: ProfileUpdate = {};
  for (const key of KEYS) {
    if (regional[key] && regional[key] !== user[key]) changes[key] = regional[key];
  }
  const changed = Object.keys(changes).length > 0;

  const currencyChanged = Boolean(user.currency) && regional.currency !== user.currency;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !changed) return;

    setSaving(true);
    setError("");

    try {
      setUser(await updateProfile(changes));
      notify.success("Regional settings updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save your settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={Globe2}
      title="Region"
      description="Where you live, so money and times look right."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <RegionalFields
          value={regional}
          onChange={(next) => {
            setRegional(next);
            setError("");
          }}
          disabled={saving}
          currencyWarning={
            currencyChanged
              ? "Changing the currency only changes the label. Your existing amounts are not converted."
              : undefined
          }
        />

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <SaveButton disabled={!changed} isLoading={saving} />
        </div>
      </form>
    </SettingsCard>
  );
}
