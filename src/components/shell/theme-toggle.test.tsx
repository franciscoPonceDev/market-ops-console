import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_KEY } from "@/lib/theme";
import { ThemeToggle } from "./theme-toggle";

function systemPrefersDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query === "(prefers-color-scheme: dark)" && dark,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeToggle", () => {
  it("follows the system setting when nothing is saved", async () => {
    systemPrefersDark(true);
    render(<ThemeToggle />);
    expect(
      await screen.findByRole("button", { name: "Dark theme", pressed: true }),
    ).toBeVisible();
  });

  it("switches the page theme and remembers it", async () => {
    systemPrefersDark(false);
    render(<ThemeToggle />);
    const button = await screen.findByRole("button", {
      name: "Dark theme",
      pressed: false,
    });
    await userEvent.setup().click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");

    await userEvent.setup().click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("light");
  });

  it("starts from the theme already on the page, over the system setting", async () => {
    systemPrefersDark(true);
    document.documentElement.setAttribute("data-theme", "light");
    render(<ThemeToggle />);
    expect(
      await screen.findByRole("button", { name: "Dark theme", pressed: false }),
    ).toBeVisible();
  });

  it("follows a change in the system setting when nothing is forced", async () => {
    let dark = false;
    let notify = () => {};
    vi.stubGlobal(
      "matchMedia",
      () =>
        ({
          get matches() {
            return dark;
          },
          addEventListener(_: string, listener: () => void) {
            notify = listener;
          },
          removeEventListener() {},
        }) as unknown as MediaQueryList,
    );
    render(<ThemeToggle />);
    await screen.findByRole("button", { name: "Dark theme", pressed: false });
    dark = true;
    act(() => notify());
    expect(
      screen.getByRole("button", { name: "Dark theme", pressed: true }),
    ).toBeVisible();
  });

  it("still switches when the browser refuses to save", async () => {
    systemPrefersDark(false);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<ThemeToggle />);
    const button = await screen.findByRole("button", { name: "Dark theme" });
    await userEvent.setup().click(button);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
