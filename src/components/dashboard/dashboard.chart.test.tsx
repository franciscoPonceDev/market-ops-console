import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy drawing isn’t spent importing it.
import "@/components/charts/revenue-chart-plot";

describe("Dashboard chart", () => {
  it("writes the chosen month to the URL and keeps focus on its point", async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn();
    render(<Dashboard dataset={dataset} />, {
      wrapper: withNuqsTestingAdapter({
        searchParams: "?market=de",
        hasMemory: true,
        onUrlUpdate,
      }),
    });
    const march = await screen.findByRole("button", { name: /^Mar 2026:/ });
    march.focus();
    await user.keyboard("{Enter}");

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Germany, Mar 2026",
      }),
    ).toBeVisible();
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ queryString: "?market=de&period=2026-03" }),
    );
    expect(march).toHaveAttribute("aria-current", "true");
    expect(march).toHaveFocus();
  });
});
