import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary, ErrorResetKey } from "./error-boundary";

/** Throws while `state.broken` is set. */
function Fragile({ state }: { state: { broken: boolean } }) {
  if (state.broken) throw new Error("secret internal detail");
  return <p>Fine now</p>;
}

function quiet() {
  // React logs caught errors; they are expected here.
  return vi.spyOn(console, "error").mockImplementation(() => {});
}

describe("ErrorBoundary", () => {
  it("shows a message with Try again, not the error, and leaves neighbours alone", () => {
    quiet();
    render(
      <div>
        <ErrorBoundary title="Alerts" titleId="alerts-error">
          <Fragile state={{ broken: true }} />
        </ErrorBoundary>
        <p>Neighbour</p>
      </div>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't show this card.",
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(
      screen.queryByText(/secret internal detail/),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Neighbour")).toBeVisible();
  });

  it("keeps the card's title", () => {
    quiet();
    render(
      <ErrorBoundary title="Alerts" titleId="alerts-error">
        <Fragile state={{ broken: true }} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("heading", { name: "Alerts" })).toBeVisible();
  });

  it("recovers on Try again, and focus does not fall to the page", async () => {
    quiet();
    const state = { broken: true };
    render(
      <ErrorBoundary title="Alerts" titleId="alerts-error">
        <section>
          <h3>Alerts</h3>
          <Fragile state={state} />
        </section>
      </ErrorBoundary>,
    );
    state.broken = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("Fine now")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.body).not.toHaveFocus();
    expect(screen.getByRole("heading", { name: "Alerts" })).toHaveFocus();
  });

  it("keeps focus on Try again when it fails again", async () => {
    quiet();
    render(
      <ErrorBoundary title="Alerts" titleId="alerts-error">
        <Fragile state={{ broken: true }} />
      </ErrorBoundary>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
  });

  it("offers Reload page for a failed download, and reloads", async () => {
    quiet();
    const reload = vi.fn();
    function Lost(): never {
      const error = new Error("Failed to load chunk /_next/static/chunks/x.js");
      error.name = "ChunkLoadError";
      throw error;
    }
    render(
      <ErrorBoundary
        title="Figures by month"
        titleId="f-error"
        onReload={reload}
      >
        <Lost />
      </ErrorBoundary>,
    );
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Reload page" }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("adds nothing to the layout when nothing fails", () => {
    const { container } = render(
      <ErrorBoundary>
        <p>Only child</p>
      </ErrorBoundary>,
    );
    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild?.tagName).toBe("P");
  });
});

describe("ErrorBoundary message", () => {
  it("can say something else when what failed isn't a card", () => {
    quiet();
    render(
      <ErrorBoundary variant="inline" message="Search isn't available.">
        <Fragile state={{ broken: true }} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Search isn't available.",
    );
    expect(screen.queryByText(/Couldn't show this card/)).toBeNull();
  });
});

describe("ErrorBoundary when the view changes", () => {
  const page = (view: string, state: { broken: boolean }) => (
    <ErrorResetKey value={view}>
      <ErrorBoundary title="Alerts" titleId="alerts-error">
        <Fragile state={state} />
      </ErrorBoundary>
    </ErrorResetKey>
  );

  it("shows the card again, without moving focus", () => {
    quiet();
    const state = { broken: true };
    const { rerender } = render(page("germany", state));
    state.broken = false;
    rerender(page("germany", state));
    expect(screen.getByRole("alert")).toBeVisible();

    rerender(page("france", state));
    expect(screen.getByText("Fine now")).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.body).toHaveFocus();
  });

  it("keeps the message when the new view fails too", () => {
    quiet();
    const state = { broken: true };
    const { rerender } = render(page("germany", state));
    rerender(page("france", state));
    expect(screen.getByRole("alert")).toBeVisible();
  });
});
