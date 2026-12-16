import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/server";
import { goOffline, renderPanel, rule, useAlertsApi } from "./alert-test-utils";

const editor = () => screen.getByRole("button", { name: "Edit rules" });

async function openForm() {
  await userEvent.click(
    await screen.findByRole("button", { name: "Edit rules" }),
  );
  await screen.findByRole("button", { name: "Save rules" });
}

const saveButton = () => screen.getByRole("button", { name: "Save rules" });
const failNext = () =>
  userEvent.click(screen.getByLabelText("Make this save fail (demo)"));
const threshold = () => screen.getByLabelText("Threshold (%)");
const flagged = () => screen.queryByRole("list", { name: "Alerts" });

async function setThreshold(value: string) {
  await userEvent.clear(threshold());
  await userEvent.type(threshold(), value);
}

/** Saved rules flag nobody; raising the threshold flags Germany. */
const quiet = { ...rule, threshold: 0 };

describe("saving alert rules", () => {
  it("flags before the server answers, with Save off meanwhile", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await setThreshold("150");
    await userEvent.click(saveButton());
    await waitFor(() => expect(flagged()).toHaveTextContent("Germany"));
    expect(api.state.rules).toEqual([quiet]);
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(saveButton());
    release();
    await waitFor(() =>
      expect(saveButton()).not.toHaveAttribute("aria-disabled"),
    );
    expect(api.state.saves).toHaveLength(1);
  });

  it("announces success politely", async () => {
    useAlertsApi([quiet]);
    const { container } = renderPanel();
    await openForm();
    await userEvent.click(saveButton());
    const message = await screen.findByText("Alert rules saved.");
    expect(container.querySelector("[aria-live='polite']")).toContainElement(
      message,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rolls back a failed save, says so and keeps the edits", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await setThreshold("150");
    await failNext();
    await userEvent.click(saveButton());
    await waitFor(() => expect(flagged()).toHaveTextContent("Germany"));
    release();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t save. The flags show the last saved rules; your edits are still in the form.",
    );
    expect(flagged()).not.toBeInTheDocument();
    expect(screen.getByText("No market breaches a rule.")).toBeInTheDocument();
    expect(threshold()).toHaveValue(150);
  });

  it("lets the message be dismissed", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    await failNext();
    await userEvent.click(saveButton());
    const alert = await screen.findByRole("alert");
    await userEvent.click(
      within(alert).getByRole("button", { name: "Dismiss" }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the draft while the editor is closed", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    await setThreshold("42");
    await userEvent.click(editor());
    expect(editor()).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("button", { name: "Save rules" }),
    ).not.toBeInTheDocument();
    await userEvent.click(editor());
    expect(threshold()).toHaveValue(42);
  });

  it("clears every flag when an empty list is saved", async () => {
    const api = useAlertsApi([{ ...rule, threshold: 150 }]);
    renderPanel();
    await openForm();
    expect(flagged()).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove rule 1" }),
    );
    await userEvent.click(saveButton());
    expect(await screen.findByText("No alert rules yet.")).toBeInTheDocument();
    expect(flagged()).not.toBeInTheDocument();
    await waitFor(() => expect(api.state.rules).toEqual([]));
  });

  it("rolls back by itself when the rules can't be reloaded either", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    server.use(
      http.get("*/api/alerts", () => new HttpResponse(null, { status: 500 })),
    );
    await setThreshold("150");
    await failNext();
    await userEvent.click(saveButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save");
    expect(flagged()).not.toBeInTheDocument();
  });

  it("reports a failed save without waiting for the reload", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    server.use(http.get("*/api/alerts", () => new Promise<never>(() => {})));
    await failNext();
    await userEvent.click(saveButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save");
    expect(saveButton()).not.toHaveAttribute("aria-disabled");
  });

  it("rolls back and says so when saving offline", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    await setThreshold("150");
    goOffline();
    await userEvent.click(saveButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save");
    expect(flagged()).not.toBeInTheDocument();
  });

  it("moves focus to Edit rules when the message is dismissed", async () => {
    useAlertsApi([quiet]);
    renderPanel();
    await openForm();
    await userEvent.click(saveButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Dismiss" }),
    );
    expect(editor()).toHaveFocus();
  });
});
