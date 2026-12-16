import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { renderPanel, rule, useAlertsApi } from "./alert-test-utils";

async function openForm() {
  await userEvent.click(
    await screen.findByRole("button", { name: "Edit rules" }),
  );
  await screen.findByRole("button", { name: "Save rules" });
}

const rows = () => screen.queryAllByRole("group", { name: /^Rule \d+$/ });
const row = (n: number) => screen.getByRole("group", { name: `Rule ${n}` });
const field = (n: number, name: string) => within(row(n)).getByLabelText(name);
const add = () => screen.getByRole("button", { name: "Add rule" });
const remove = (n: number) =>
  userEvent.click(screen.getByRole("button", { name: `Remove rule ${n}` }));
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Save rules" }));

describe("AlertForm rows", () => {
  it("shows the saved rules", async () => {
    useAlertsApi([rule]);
    renderPanel();
    await openForm();
    expect(rows()).toHaveLength(1);
    expect(field(1, "Measure")).toHaveValue("attainment");
    expect(field(1, "Condition")).toHaveValue("below");
    expect(field(1, "Threshold (%)")).toHaveValue(100);
    expect(field(1, "Where")).toHaveValue("market:de");
    expect(field(1, "Severity")).toHaveValue("critical");
  });

  it("adds a row and focuses it", async () => {
    useAlertsApi();
    renderPanel();
    await openForm();
    await userEvent.click(add());
    expect(rows()).toHaveLength(1);
    expect(field(1, "Measure")).toHaveFocus();
    expect(field(1, "Threshold (%)")).toHaveValue(null);
  });

  it("stops adding at 20 rules", async () => {
    useAlertsApi(
      Array.from({ length: 20 }, (_, i) => ({
        ...rule,
        severity: i < 10 ? ("critical" as const) : ("warning" as const),
        scope: `market:${dataset.markets[i % 10]!.id}`,
      })),
    );
    renderPanel();
    await openForm();
    expect(add()).toBeDisabled();
  });

  it("moves focus to the next row, or to Add rule after the last", async () => {
    useAlertsApi([rule, { ...rule, severity: "warning" }]);
    renderPanel();
    await openForm();
    await remove(1);
    expect(rows()).toHaveLength(1);
    expect(field(1, "Severity")).toHaveValue("warning");
    expect(field(1, "Measure")).toHaveFocus();
    await remove(1);
    expect(add()).toHaveFocus();
  });
});

describe("AlertForm validation", () => {
  it("links and announces the errors, focuses the first and sends nothing", async () => {
    const api = useAlertsApi([rule]);
    renderPanel();
    await openForm();
    await userEvent.clear(field(1, "Threshold (%)"));
    await userEvent.click(add());
    await userEvent.type(field(2, "Threshold (%)"), "500");
    await save();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "2 problems stop the rules being saved.",
    );
    const first = field(1, "Threshold (%)");
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute("aria-invalid", "true");
    expect(first).toHaveAccessibleDescription("Enter a number.");
    expect(field(2, "Threshold (%)")).toHaveAccessibleDescription(
      "Use a value from 0 to 200.",
    );
    expect(api.state.saves).toEqual([]);
  });

  it("clears a range error when another measure makes the value valid", async () => {
    useAlertsApi([rule]);
    renderPanel();
    await openForm();
    await userEvent.selectOptions(field(1, "Measure"), "growth");
    await userEvent.clear(field(1, "Threshold (%)"));
    await userEvent.type(field(1, "Threshold (%)"), "150");
    await save();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await userEvent.selectOptions(field(1, "Measure"), "attainment");
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
    expect(field(1, "Threshold (%)")).not.toHaveAttribute("aria-invalid");
  });

  it.each([
    [1, "Where", "all"],
    [2, "Condition", "above"],
    [2, "Severity", "warning"],
  ])(
    "clears a duplicate when rule %i changes its %s",
    async (n, name, value) => {
      useAlertsApi([rule]);
      renderPanel();
      await openForm();
      await userEvent.click(add());
      await userEvent.type(field(2, "Threshold (%)"), "90");
      await userEvent.selectOptions(field(2, "Where"), rule.scope);
      await userEvent.selectOptions(field(2, "Severity"), rule.severity);
      await save();
      expect(await screen.findByText("Same as rule 1.")).toBeInTheDocument();
      await userEvent.selectOptions(field(n, name), value);
      await waitFor(() =>
        expect(screen.queryByText("Same as rule 1.")).not.toBeInTheDocument(),
      );
    },
  );

  it("shows no error on a row added after a save", async () => {
    useAlertsApi([rule]);
    renderPanel();
    await openForm();
    await save();
    await screen.findByText("Alert rules saved.");
    await userEvent.click(add());
    await userEvent.type(field(2, "Threshold (%)"), "9");
    await userEvent.clear(field(2, "Threshold (%)"));
    expect(screen.queryByText("Enter a number.")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await save();
    expect(await screen.findByText("Enter a number.")).toBeInTheDocument();
  });
});
