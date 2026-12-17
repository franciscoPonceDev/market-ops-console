import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { input } from "@/components/chat/chat-test-utils";
import {
  openPalette,
  options,
  palette,
  queryPalette,
  renderHome,
  search,
  trigger,
} from "./palette-test-utils";
// Loaded up front, so the first wait in a cold run doesn't include fetching the dialog.
import "./command-dialog";

afterEach(() => vi.restoreAllMocks());

const closed = () => waitFor(() => expect(queryPalette()).toBeNull());

describe("Command palette: opening and closing", () => {
  it("opens from the header button with the search focused", async () => {
    const { user } = renderHome();
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger());
    await screen.findByRole("dialog", { name: "Command palette" });
    expect(search()).toHaveFocus();
  });

  it.each(["{Control>}k{/Control}", "{Meta>}k{/Meta}"])(
    "toggles with %s",
    async (keys) => {
      const { user } = renderHome();
      await user.keyboard(keys);
      await screen.findByRole("dialog", { name: "Command palette" });
      await user.keyboard(keys);
      await closed();
    },
  );

  it.each([
    "{Control>}{Shift>}K{/Shift}{/Control}",
    "{Control>}{Alt>}k{/Alt}{/Control}",
  ])("leaves %s alone", async (keys) => {
    const { user } = renderHome();
    await openPalette(user);
    await user.keyboard("{Escape}");
    await closed();
    await user.keyboard(keys);
    expect(queryPalette()).toBeNull();
  });

  it.each([
    ["Escape", "{Escape}"],
    ["Ctrl+K", "{Control>}k{/Control}"],
  ])("gives focus back on %s", async (_, keys) => {
    const { user } = renderHome();
    await user.click(input());
    await openPalette(user);
    await user.keyboard(keys);
    await closed();
    expect(input()).toHaveFocus();

    await user.click(trigger());
    await screen.findByRole("dialog", { name: "Command palette" });
    await user.keyboard(keys);
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it("gives focus back after an outside click", async () => {
    const { user } = renderHome();
    await user.click(input());
    await openPalette(user);
    const overlay = palette().previousElementSibling;
    if (!overlay) throw new Error("no overlay");
    await user.click(overlay);
    await closed();
    expect(input()).toHaveFocus();
  });

  it("starts empty each time it opens", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "germ");
    await user.keyboard("{Escape}");
    await closed();
    await openPalette(user);
    expect(search()).toHaveValue("");
  });
});

const status = () => within(palette()).getByRole("status");
const viewHeading = (name: RegExp) =>
  screen.getByRole("heading", { level: 2, name });

describe("Command palette: results", () => {
  it("announces how many there are, or that there are none", async () => {
    const { user } = renderHome();
    await openPalette(user);
    // 1 portfolio, 4 regions, 13 markets, 5 products and the mode switch.
    expect(status()).toHaveTextContent("24 results");
    await user.type(search(), "germany");
    expect(status()).toHaveTextContent("1 result");
    expect(options()).toEqual(["Germany", "Ask assistant: germany"]);
    await user.clear(search());
    await user.type(search(), "zzz");
    expect(status()).toHaveTextContent(
      "No places match. Press Enter to ask the assistant.",
    );
  });
});

describe("Command palette: going somewhere", () => {
  it("names places for the URL as it is now, even if it changes while open", async () => {
    const { user } = renderHome("/?market=de");
    await openPalette(user);
    await user.type(search(), "veltrix");
    expect(options()[0]).toBe("Veltrix in Germany");
    act(() => {
      window.history.pushState(null, "", "/?market=fr&mode=analyst");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await waitFor(() => expect(options()[0]).toBe("Veltrix in France"));
    await user.clear(search());
    await user.type(search(), "switch");
    expect(options()[0]).toBe("Switch to executive view");
  });

  it("shows the place and focuses its heading", async () => {
    const { user } = renderHome("/?period=2026-03");
    const push = vi.spyOn(window.history, "pushState");
    await openPalette(user);
    await user.type(search(), "germany{Enter}");
    await closed();
    expect(push).toHaveBeenCalledOnce();
    expect(
      Object.fromEntries(new URLSearchParams(window.location.search)),
    ).toEqual({ period: "2026-03", market: "de" });
    await waitFor(() => expect(viewHeading(/^Germany/)).toHaveFocus());
  });

  it("uses the URL as it is when the place is chosen", async () => {
    const { user } = renderHome("/?market=de");
    await openPalette(user);
    await user.type(search(), "veltrix");
    act(() => {
      window.history.pushState(null, "", "/?market=fr");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await user.keyboard("{Enter}");
    await closed();
    expect(window.location.search).toBe("?market=fr&product=veltrix");
  });

  it.each([
    ["/", "portfolio", /^Portfolio/],
    ["/?market=de", "germany", /^Germany/],
  ])("adds no history when already at %s", async (url, query, heading) => {
    const { user } = renderHome(url);
    const push = vi.spyOn(window.history, "pushState");
    await openPalette(user);
    await user.type(search(), `${query}{Enter}`);
    await closed();
    expect(push).not.toHaveBeenCalled();
    expect(viewHeading(heading)).toHaveFocus();
  });
});

describe("Command palette: switching mode", () => {
  const radio = (name: string) => screen.getByRole("radio", { name });

  it.each([
    ["/", "Switch to analyst view", "?mode=analyst", "Analyst"],
    ["/?mode=analyst", "Switch to executive view", "", "Executive"],
  ])("from %s: %s", async (url, option, expected, checked) => {
    const { user } = renderHome(url);
    const push = vi.spyOn(window.history, "pushState");
    await user.click(input());
    await openPalette(user);
    await user.click(within(palette()).getByRole("option", { name: option }));
    await closed();
    expect(window.location.search).toBe(expected);
    expect(push).not.toHaveBeenCalled();
    await waitFor(() => expect(radio(checked)).toBeChecked());
    expect(input()).toHaveFocus();
  });

  it("goes to the heading when the old place has gone", async () => {
    const { user } = renderHome();
    const gone = document.body.appendChild(document.createElement("button"));
    gone.focus();
    await openPalette(user);
    gone.remove();
    await user.type(search(), "analyst{Enter}");
    await closed();
    expect(viewHeading(/^Portfolio/)).toHaveFocus();
  });
});
