"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

const WELCOME_PATH = "/welcome";

export default function AuthGuard({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isLoading, serverUnreachable, refreshUser } = useAuth();
  // Fast loads never see the "waking up" text: it appears after 4 seconds.
  const [slow, setSlow] = useState(false);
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

  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [isLoading]);

  if (serverUnreachable) {
    return (
      <Shell>
        <p className="text-base font-medium text-white">
          Can&apos;t reach Params right now
        </p>
        <p className="max-w-xs text-sm text-white/60">
          This is usually a short outage or your connection. Your data is safe
          and you are not signed out.
        </p>
        <button
          type="button"
          onClick={() => {
            // Called from a click, so it never runs during render.
            void refreshUser();
          }}
          className="mt-1 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
        >
          Try again
        </button>
      </Shell>
    );
  }

  // Wait for the session check, and never flash the wrong page while redirecting.
  if (isLoading || destination || !user) {
    return (
      <Shell>
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
        {isLoading && slow && (
          <div role="status" aria-live="polite" className="flex flex-col gap-1">
            <p className="text-base font-medium text-white">
              Params is waking up
            </p>
            <p className="max-w-xs text-sm text-white/60">
              The free server sleeps when nobody is using it, so the first
              visit can take up to a minute. Your data is safe. This page will
              open by itself.
            </p>
          </div>
        )}
      </Shell>
    );
  }

  return <>{children}</>;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#09090f] px-6 text-center">
      {children}
    </div>
  );
}
