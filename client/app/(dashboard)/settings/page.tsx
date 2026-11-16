"use client";

import { useAuth } from "@/app/context/AuthContext";
import AppearanceSection from "@/components/settings/AppearanceSection";
import DeleteAccountSection from "@/components/settings/DeleteAccountSection";
import ProfileSection from "@/components/settings/ProfileSection";
import RegionSection from "@/components/settings/RegionSection";
import SecuritySection from "@/components/settings/SecuritySection";

export default function SettingsPage() {
  const { user } = useAuth();

  // The dashboard layout only renders pages for a signed-in user, but the
  // type still allows null.
  if (!user) return null;

  return (
    <main className="mx-auto max-w-3xl space-y-6 text-base-content">
      <header>
        <p className="mb-2 text-sm font-medium text-violet-500">YOUR ACCOUNT</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-base-content/65 sm:text-base">
          Manage your profile, region, data and account.
        </p>
      </header>

      {/* key = saved values, so each form restarts from what is saved. */}
      <ProfileSection key={`${user.name}|${user.avatar}`} user={user} />
      <RegionSection key={`${user.country}|${user.currency}|${user.timezone}`} user={user} />
      <AppearanceSection />
      <SecuritySection />
      <DeleteAccountSection user={user} />
    </main>
  );
}
