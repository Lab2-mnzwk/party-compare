export type ThemeChoice = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "party-compare-theme";

export const THEME_OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: "light", label: "ライト" },
  { id: "dark", label: "ダーク" },
  { id: "system", label: "システム" },
];

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeChoice(value)) return value;
  } catch {
    // localStorage が使えない環境ではシステムの設定に従う
  }
  return "system";
}

export function storeTheme(theme: ThemeChoice) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 保存できなくても、この画面の中では選んだ色を使う
  }
}

export function applyTheme(theme: ThemeChoice) {
  document.documentElement.setAttribute("data-theme", theme);
}
