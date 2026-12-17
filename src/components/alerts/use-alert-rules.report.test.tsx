import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryProvider } from "@/components/query-provider";
import { reportError } from "@/lib/report-error";
import { server } from "@/mocks/server";
import { useSaveAlertRules } from "./use-alert-rules";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

afterEach(() => vi.mocked(reportError).mockClear());

function Save() {
  const { mutate, status } = useSaveAlertRules();
  return (
    <button onClick={() => mutate({ rules: [], fail: false })}>
      save {status}
    </button>
  );
}

describe("saving alert rules, reported", () => {
  it("names a failed save by its mutation key", async () => {
    server.use(
      http.put("*/api/alerts", () => new HttpResponse(null, { status: 500 })),
    );
    render(
      <QueryProvider>
        <Save />
      </QueryProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "save idle" }));
    await waitFor(() =>
      expect(reportError).toHaveBeenCalledExactlyOnceWith(
        "Mutation failed: save-alert-rules",
        expect.objectContaining({ message: "Saving alert rules: 500" }),
      ),
    );
  });
});
