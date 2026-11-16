import type { ReactNode } from "react";
import AuthGuard from "@/components/AuthGuard";

// One-time pages shown to a signed-in user before the dashboard (no sidebar).
// AuthGuard sends signed-out visitors to /login, and anyone who has already
// finished or skipped the welcome step on to the app.
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
