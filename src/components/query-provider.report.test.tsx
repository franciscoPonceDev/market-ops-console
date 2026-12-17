import { CancelledError, useMutation, useQuery } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { QueryProvider } from "./query-provider";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

afterEach(() => vi.mocked(reportError).mockClear());

function FailingQuery({ error }: { error: Error }) {
  const { status } = useQuery({
    queryKey: ["alert-rules"],
    queryFn: () => Promise.reject(error),
    retry: false,
  });
  return <p>query {status}</p>;
}

function FailingSave({ error }: { error: Error }) {
  const { mutate, status } = useMutation({
    mutationKey: ["save-alert-rules"],
    mutationFn: () => Promise.reject(error),
  });
  return <button onClick={() => mutate()}>save {status}</button>;
}

describe("QueryProvider reporting", () => {
  it("reports a query that failed", async () => {
    const error = new Error("Alert rules: 500");
    render(
      <QueryProvider>
        <FailingQuery error={error} />
      </QueryProvider>,
    );
    await screen.findByText("query error");
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Query failed: alert-rules",
      error,
    );
  });

  it("reports a mutation that failed", async () => {
    const error = new Error("Saving alert rules: 500");
    render(
      <QueryProvider>
        <FailingSave error={error} />
      </QueryProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "save idle" }));
    await screen.findByRole("button", { name: "save error" });
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "Mutation failed: save-alert-rules",
      error,
    );
  });

  it("does not report a query that was cancelled", async () => {
    function Cancelled() {
      const { status } = useQuery({
        queryKey: ["live"],
        // What a cancelled request ends as, when its last state isn't put back.
        queryFn: () => Promise.reject(new CancelledError({ revert: false })),
        retry: false,
      });
      return <p>query {status}</p>;
    }
    render(
      <QueryProvider>
        <Cancelled />
      </QueryProvider>,
    );
    await screen.findByText("query error");
    expect(reportError).not.toHaveBeenCalled();
  });
});
