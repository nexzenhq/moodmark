import { storage } from "#imports";

export const THEME_KEY = "moodmark_dark";

export const themeItem = storage.defineItem<boolean>(`local:${THEME_KEY}`);

export const getSystemDark = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches;

export const readCachedDark = () => {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === null) return getSystemDark();
  return stored === "true";
};

export const applyDarkClass = (dark: boolean) => {
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = !dark ? "light" : "dark";
  localStorage.setItem(THEME_KEY, String(dark));
};
