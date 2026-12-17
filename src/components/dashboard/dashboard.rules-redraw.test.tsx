import { render, screen } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { rule, useAlertsApi } from "@/components/alerts/alert-test-utils";
import { dataset } from "@/components/chat/chat-test-utils";
import { resolveView } from "@/lib/resolve-view";
import { Dashboard } from "./dashboard";

// The dashboard resolves the view each time it redraws, so the calls count redraws.
vi.mock("@/lib/resolve-view", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/resolve-view")>();
  return { ...actual, resolveView: vi.fn(actual.resolveView) };
});

describe("Dashboard redraws", () => {
  it("does not redraw when the alert rules arrive and no market breaches one", async () => {
    useAlertsApi([{ ...rule, threshold: 1 }]);
    render(<Dashboard dataset={dataset} />, {
      wrapper: withNuqsTestingAdapter({ hasMemory: true }),
    });
    vi.mocked(resolveView).mockClear();
    await screen.findByRole("button", { name: "Edit rules" });
    expect(resolveView).not.toHaveBeenCalled();
  });
});
