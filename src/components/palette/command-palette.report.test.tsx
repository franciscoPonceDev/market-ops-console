import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { renderHome, trigger } from "./palette-test-utils";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

// The palette's code can't be downloaded.
vi.mock("./command-dialog", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

afterEach(() => vi.mocked(reportError).mockClear());

describe("the command palette when its code fails to load", () => {
  it("reports it, and still tells the reader", async () => {
    const { user } = renderHome();
    await user.click(trigger());
    await screen.findByText("Search couldn't load.");
    expect(reportError).toHaveBeenCalledWith(
      "Command palette failed to load",
      expect.any(Error),
    );
  });
});
