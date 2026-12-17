import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "@/mocks/server";
import { openForm, renderPanel, rule, useAlertsApi } from "./alert-test-utils";

/** Waits for ever, like a server that has hung. */
const hang = () => new Promise<never>(() => {});

/** Keeps the real limit visible to the test but doesn't make it wait for it. */
function shortenTimeouts() {
  const limits: number[] = [];
  const real = AbortSignal.timeout.bind(AbortSignal);
  vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
    limits.push(ms);
    return real(100);
  });
  return limits;
}

afterEach(() => vi.restoreAllMocks());

describe("alert rules that never answer", () => {
  it("stop loading after 10 seconds and offer a retry", async () => {
    const limits = shortenTimeouts();
    server.use(http.get("*/api/alerts", hang));
    renderPanel();
    expect(
      await screen.findByText("Couldn’t load the alert rules."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(limits).toContain(10_000);
  });

  it("stop saving after 10 seconds and say it failed", async () => {
    useAlertsApi([{ ...rule, threshold: 0 }]);
    renderPanel();
    await openForm();
    const limits = shortenTimeouts();
    server.use(http.put("*/api/alerts", hang));
    await userEvent.click(screen.getByRole("button", { name: "Save rules" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save");
    expect(limits).toContain(10_000);
  });
});
