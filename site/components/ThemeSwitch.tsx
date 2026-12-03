"use client";

import { useEffect, useState } from "react";
import { THEME_OPTIONS, applyTheme, readStoredTheme, storeTheme, type ThemeChoice } from "@/lib/theme";

export function ThemeSwitch({ className }: { className?: string }) {
  const [theme, setTheme] = useState<ThemeChoice>("system");

  useEffect(() => {
    const onStorage = () => {
      const stored = readStoredTheme();
      setTheme(stored);
      applyTheme(stored);
    };
    onStorage();
    window.addEventListener("party-compare-theme", onStorage);
    return () => window.removeEventListener("party-compare-theme", onStorage);
  }, []);

  function choose(next: ThemeChoice) {
    setTheme(next);
    storeTheme(next);
    applyTheme(next);
    window.dispatchEvent(new Event("party-compare-theme"));
  }

  return (
    <div className={className ? `theme-switch ${className}` : "theme-switch"} role="group" aria-label="表示の色">
      {THEME_OPTIONS.map((option) => (
        <button key={option.id} type="button" aria-pressed={theme === option.id} onClick={() => choose(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
