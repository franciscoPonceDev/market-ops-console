import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

const stubbed = [
  "offsetHeight",
  "offsetWidth",
  "clientHeight",
  "clientWidth",
] as const;
const originals = stubbed.map((name) =>
  Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
);
beforeAll(() => {
  stubbed.forEach((name, i) =>
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        if (this.tagName === "TR") return 32;
        if (this.hasAttribute("data-scroll-x")) return 384;
        return originals[i]?.get?.call(this) ?? 0;
      },
    }),
  );
});
afterAll(() => {
  stubbed.forEach((name, i) => {
    const original = originals[i];
    if (original) Object.defineProperty(HTMLElement.prototype, name, original);
    else Reflect.deleteProperty(HTMLElement.prototype, name);
  });
});

const renderAt = (searchParams: string) =>
  render(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <Dashboard dataset={dataset} />
    </NuqsTestingAdapter>,
  );

// The table is loaded on demand, which can take over a second in a full run.
const facts = () =>
  screen.findByRole("table", { name: "Figures by month" }, { timeout: 5000 });
const risks = () => screen.queryByRole("heading", { name: "Top risks" });

describe("Dashboard by mode", () => {
  it("shows top risks and no figures table in Executive", () => {
    renderAt("");
    expect(risks()).toBeInTheDocument();
    expect(
      screen.queryByRole("table", { name: "Figures by month" }),
    ).not.toBeInTheDocument();
  });

  it("shows the figures table and no top risks in Analyst", async () => {
    renderAt("?mode=analyst");
    expect(await facts()).toHaveAttribute("aria-rowcount", "1561");
    expect(risks()).not.toBeInTheDocument();
  });

  it.each(["?market=de", "?market=de&mode=analyst"])(
    "keeps the products table at %s",
    (search) => {
      renderAt(search);
      expect(
        screen.getByRole("table", { name: "Products in Germany" }),
      ).toBeInTheDocument();
    },
  );

  it("keeps sort and hidden columns through a drill", async () => {
    const at = (searchParams: string) => (
      <NuqsTestingAdapter searchParams={searchParams} hasMemory>
        <Dashboard dataset={dataset} />
      </NuqsTestingAdapter>
    );
    const { rerender } = render(at("?mode=analyst"));
    const header = async (name: RegExp) =>
      within(await facts()).getByRole("columnheader", { name });
    await facts();
    await userEvent.click(screen.getByRole("button", { name: "Columns" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Units" }));
    await userEvent.click(within(await header(/^Revenue/)).getByRole("button"));

    rerender(at("?mode=analyst&market=de"));

    expect(await facts()).toHaveAttribute("aria-rowcount", "121");
    expect(await header(/^Revenue/)).toHaveAttribute("aria-sort", "descending");
    expect(
      within(await facts()).queryByRole("columnheader", { name: /Units/ }),
    ).not.toBeInTheDocument();
  });
});
