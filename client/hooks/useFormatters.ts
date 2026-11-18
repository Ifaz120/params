"use client";

import { useMemo } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { createFormatters } from "@/lib/format";

// Money, number and date formatting that follows the signed-in person's saved
// country, currency and timezone (Settings > Region). It updates everywhere
// as soon as they save a change, because it reads the user from AuthContext.
export function useFormatters() {
  const { user } = useAuth();
  const country = user?.country ?? "";
  const currency = user?.currency ?? "";
  const timezone = user?.timezone ?? "";

  return useMemo(
    () => createFormatters({ country, currency, timezone }),
    [country, currency, timezone]
  );
}
