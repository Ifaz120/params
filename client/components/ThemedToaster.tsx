"use client";

import { Toaster } from "sonner";
import { useTheme } from "@/app/context/ThemeContext";

export default function ThemedToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      richColors
      closeButton
    />
  );
}
