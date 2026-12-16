import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  withNuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { HeaderControls } from "./header-controls";

const periods = ["2026-03", "2026-04", "2026-05"];

function setup(searchParams: string) {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  render(<HeaderControls periods={periods} latestPeriod="2026-05" />, {
    wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate }),
  });
  const lastUpdate = () => {
    const event = onUrlUpdate.mock.calls.at(-1)?.[0];
    if (!event) throw new Error("no URL update");
    return event;
  };
  return { onUrlUpdate, lastUpdate };
}

describe("HeaderControls", () => {
  it("shows the URL's mode and period", () => {
    setup("?mode=analyst&period=2026-03");
    expect(screen.getByRole("radio", { name: "Analyst" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveValue(
      "2026-03",
    );
  });

  it("shows Executive and the latest period for an empty URL", () => {
    setup("");
    expect(screen.getByRole("radio", { name: "Executive" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveValue(
      "2026-05",
    );
  });

  it("pushes a picked period and keeps the other params", async () => {
    const { lastUpdate } = setup("?market=de&foo=bar");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Period" }),
      "2026-03",
    );
    const event = lastUpdate();
    expect(event.options.history).toBe("push");
    expect(Object.fromEntries(event.searchParams)).toEqual({
      market: "de",
      foo: "bar",
      period: "2026-03",
    });
  });

  it("keeps the latest period in the URL when it is picked", async () => {
    const { lastUpdate } = setup("?market=de&period=2026-03");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Period" }),
      "2026-05",
    );
    expect(lastUpdate().searchParams.get("period")).toBe("2026-05");
  });

  it("replaces history when the mode changes and keeps the other params", async () => {
    const { lastUpdate } = setup("?market=de&period=2026-03&foo=bar");
    await userEvent.click(screen.getByRole("radio", { name: "Analyst" }));
    const event = lastUpdate();
    expect(event.options.history).toBe("replace");
    expect(Object.fromEntries(event.searchParams)).toEqual({
      market: "de",
      period: "2026-03",
      foo: "bar",
      mode: "analyst",
    });
  });
});
