"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Globe2, X } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";

// A gentle reminder for anyone who has not saved their country, currency
// and timezone yet (existing users, and people who skipped the welcome
// step). Hidden on the Settings page, where they can do it right away, and
// hidden for the rest of the visit once dismissed.
export default function ProfileBanner() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);

  if (!user || user.profileCompletedAt || dismissed || pathname === "/settings") {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-violet-500/25 bg-violet-500/[0.08] p-4 sm:px-5"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg shadow-violet-600/20">
        <Globe2 size={20} />
      </div>

      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-semibold text-base-content">
          Complete your profile
        </p>
        <p className="mt-0.5 text-sm text-base-content/65">
          Choose your country, currency and timezone so Params shows money and
          times the way you expect.
        </p>
      </div>

      <Link
        href="/settings"
        className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
      >
        Complete profile
        <ArrowRight size={16} />
      </Link>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="rounded-lg p-1.5 text-base-content/50 transition hover:bg-base-content/10 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
      >
        <X size={18} />
      </button>
    </div>
  );
}
