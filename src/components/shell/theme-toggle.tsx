"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { currentTheme, setTheme, subscribeTheme } from "@/lib/theme";

/** Light or dark. The server can't know the theme, so the button waits for the browser before it shows a state. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => null);
  const dark = theme === "dark";
  const Icon = dark ? Moon : Sun;
  return (
    <Button
      variant="ghost"
      shape="icon"
      aria-label="Dark theme"
      aria-pressed={theme === null ? undefined : dark}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      disabled={theme === null}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <Icon aria-hidden="true" className="size-4" />
    </Button>
  );
}
