"use client";

import { useAuth } from "@/app/context/AuthContext";
import AccountHero from "@/components/settings/AccountHero";
import AppearanceSection from "@/components/settings/AppearanceSection";
import DeleteAccountSection from "@/components/settings/DeleteAccountSection";
import ProfileSection from "@/components/settings/ProfileSection";
import RegionSection from "@/components/settings/RegionSection";
import SecuritySection from "@/components/settings/SecuritySection";
import PageHeader from "@/components/ui/page-header";

export default function SettingsPage() {
  const { user } = useAuth();

  // The dashboard layout only renders pages for a signed-in user, but the
  // type still allows null.
  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 text-base-content">
      <PageHeader title="Settings" />

      <AccountHero user={user} />

      {/* key = saved values, so each form restarts from what is saved. */}
      <ProfileSection key={`${user.name}|${user.avatar}`} user={user} />
      <RegionSection key={`${user.country}|${user.currency}|${user.timezone}`} user={user} />
      <AppearanceSection />
      <SecuritySection />
      <DeleteAccountSection user={user} />
    </div>
  );
}
