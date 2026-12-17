export type Theme = "light" | "dark";

/** Where the choice is saved. public/theme.js reads the same key before the page paints. */
export const THEME_KEY = "theme";

const SYSTEM_DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

/** The theme showing now: one forced on the page, else the system's. */
export function currentTheme(): Theme {
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  return window.matchMedia(SYSTEM_DARK).matches ? "dark" : "light";
}

/** Calls back when the theme changes, by a choice here or in the system settings. */
export function subscribeTheme(onChange: () => void) {
  listeners.add(onChange);
  const system = window.matchMedia(SYSTEM_DARK);
  system.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    system.removeEventListener("change", onChange);
  };
}

/** Forces the theme and saves it. A browser that refuses storage still gets the theme until it reloads. */
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage is blocked; the page still switches.
  }
  for (const listener of listeners) listener();
}
