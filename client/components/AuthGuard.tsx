"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

const WELCOME_PATH = "/welcome";

export default function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Decide where this visitor belongs.
  //  - Not signed in: the login page.
  //  - Brand-new account that has not continued or skipped the welcome
  //    step: the welcome page, whatever page they tried to open.
  //  - Everyone else on the welcome page: the app (it is a one-time step).
  const destination = isLoading
    ? null
    : !user
      ? "/login"
      : user.needsOnboarding && pathname !== WELCOME_PATH
        ? WELCOME_PATH
        : !user.needsOnboarding && pathname === WELCOME_PATH
          ? "/home"
          : null;

  useEffect(() => {
    if (destination) {
      router.replace(destination);
    }
  }, [destination, router]);

  // Wait for the session check, and never flash the wrong page while redirecting.
  if (isLoading || destination || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090f]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
