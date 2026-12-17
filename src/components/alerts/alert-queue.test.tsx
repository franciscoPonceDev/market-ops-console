import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { openForm, renderPanel, rule, useAlertsApi } from "./alert-test-utils";

const saveButton = () => screen.getByRole("button", { name: "Save rules" });
const failBox = () => screen.getByLabelText("Make this save fail (demo)");
const threshold = () => screen.getByLabelText("Threshold (%)");
const flagged = () => screen.queryByRole("list", { name: "Alerts" });
const saved = () => screen.queryByText("Alert rules saved.");

const quiet = { ...rule, threshold: 0 };
const at = (value: number) => ({ ...rule, threshold: value });

/** Types a threshold and presses Save. */
async function submit(value: string) {
  await userEvent.clear(threshold());
  await userEvent.type(threshold(), value);
  await userEvent.click(saveButton());
}

describe("saving again while a save is running", () => {
  it("saves the newer rules once the first save settles, and says saved only then", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await submit("150");
    await submit("120");
    expect(api.state.saves).toEqual([[at(150)]]);
    const releaseSecond = api.hold();
    release();
    await waitFor(() => expect(api.state.saves).toHaveLength(2));
    expect(saved()).not.toBeInTheDocument();
    releaseSecond();
    expect(await screen.findByText("Alert rules saved.")).toBeInTheDocument();
    expect(api.state.saves[1]).toEqual([at(120)]);
    expect(api.state.rules).toEqual([at(120)]);
  });

  it("sends only the latest of several waiting submits", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await submit("150");
    await submit("130");
    await submit("110");
    release();
    await waitFor(() => expect(api.state.rules).toEqual([at(110)]));
    expect(api.state.saves).toEqual([[at(150)], [at(110)]]);
  });

  it("keeps the newer rules when the first save fails and the second works", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await userEvent.click(failBox());
    await submit("150");
    await userEvent.click(failBox());
    await submit("120");
    release();
    expect(await screen.findByText("Alert rules saved.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(api.state.rules).toEqual([at(120)]);
    expect(flagged()).toHaveTextContent("Germany");
    expect(threshold()).toHaveValue(120);
  });

  it("rolls back to the last accepted rules when the last save fails", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await submit("150");
    await userEvent.click(failBox());
    await submit("120");
    release();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save");
    expect(saved()).not.toBeInTheDocument();
    expect(api.state.rules).toEqual([at(150)]);
    await waitFor(() => expect(flagged()).toHaveTextContent("Germany"));
    expect(threshold()).toHaveValue(120);
  });

  it("sends nothing new for a second press with the same rules", async () => {
    const api = useAlertsApi([quiet]);
    const release = api.hold();
    renderPanel();
    await openForm();
    await submit("150");
    await userEvent.click(saveButton());
    release();
    expect(await screen.findByText("Alert rules saved.")).toBeInTheDocument();
    expect(api.state.saves).toHaveLength(1);
  });
});
