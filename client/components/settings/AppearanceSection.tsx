"use client";

import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { useTheme, type Theme } from "@/app/context/ThemeContext";
import SettingsCard from "@/components/settings/SettingsCard";

const choices: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

// The theme is remembered in this browser only (not in your account).
export default function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <SettingsCard
      icon={Palette}
      title="Appearance"
      description="Saved on this device."
    >
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2 sm:max-w-md">
        {choices.map(({ value, label, icon: Icon }) => {
          const active = theme === value;

          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                active
                  ? "border-violet-500 bg-violet-500/10 text-violet-500"
                  : "border-base-300 text-base-content/65 hover:border-violet-500/40 hover:text-base-content"
              }`}
            >
              <Icon size={20} />
              {label}
            </button>
          );
        })}
      </div>
    </SettingsCard>
  );
}
