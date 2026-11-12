
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Theme = "dark" | "light" | "system";

type ThemeContextType = {
  theme: Theme;
  resolvedTheme: "dark" | "light";
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");

  // Load the saved preference and listen for system theme changes.
  useEffect(() => {
    const savedTheme = localStorage.getItem("params-theme") as Theme | null;

    const initialTheme: Theme =
      savedTheme === "dark" ||
      savedTheme === "light" ||
      savedTheme === "system"
        ? savedTheme
        : "dark";

    setThemeState(initialTheme);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = (selectedTheme: Theme) => {
      const actualTheme =
        selectedTheme === "system"
          ? mediaQuery.matches
            ? "dark"
            : "light"
          : selectedTheme;

      setResolvedTheme(actualTheme);
      document.documentElement.setAttribute("data-theme", actualTheme);
      document.documentElement.style.colorScheme = actualTheme;
    };

    applyTheme(initialTheme);

    const handleSystemChange = () => {
      if (initialTheme === "system") {
        applyTheme("system");
      }
    };

    mediaQuery.addEventListener("change", handleSystemChange);

    return () => {
      mediaQuery.removeEventListener("change", handleSystemChange);
    };
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem("params-theme", newTheme);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const actualTheme =
      newTheme === "system"
        ? mediaQuery.matches
          ? "dark"
          : "light"
        : newTheme;

    setResolvedTheme(actualTheme);
    document.documentElement.setAttribute("data-theme", actualTheme);
    document.documentElement.style.colorScheme = actualTheme;
  };

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, setTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}
