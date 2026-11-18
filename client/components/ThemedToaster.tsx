"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "sonner";
import { useTheme } from "@/app/context/ThemeContext";

// Matches the `lg` breakpoint where the bottom tab bar (SideNav) is hidden.
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// Below `lg` the 64px tab bar (plus the iPhone home-bar inset) sits at the
// bottom, so toasts are lifted above it with a 16px gap.
const aboveTabBar = "calc(5rem + env(safe-area-inset-bottom, 0px))";

// On wide screens toasts appear at the top right, just under the 76px top bar
// (so the bell and avatar stay uncovered) with a 12px gap.
const belowTopBar = { top: "5.5rem", right: "1.5rem" };

export default function ThemedToaster() {
  const { resolvedTheme } = useTheme();

  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  );

  const offset = isDesktop ? belowTopBar : { bottom: aboveTabBar };

  return (
    <Toaster
      theme={resolvedTheme}
      position={isDesktop ? "top-right" : "bottom-right"}
      richColors
      closeButton
      offset={offset}
      mobileOffset={{ bottom: aboveTabBar }}
    />
  );
}
