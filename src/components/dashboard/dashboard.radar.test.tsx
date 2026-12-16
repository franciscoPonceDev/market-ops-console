import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

function renderAt(searchParams: string) {
  const onUrlUpdate = vi.fn();
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({
      searchParams,
      hasMemory: true,
      onUrlUpdate,
    }),
  });
  return { onUrlUpdate, user: userEvent.setup() };
}

const legend = () => screen.getByRole("list", { name: "Compared" });
const compared = () =>
  within(legend())
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("Dashboard radar", () => {
  it.each([
    ["", ["North America", "Europe", "APAC", "LATAM"]],
    ["?region=latam", ["Brazil", "Mexico"]],
    ["?market=mx", ["Mexico", "Brazil"]],
  ])("compares the view's defaults for %j", (search, names) => {
    renderAt(search);
    expect(compared()).toEqual(names);
  });

  it("follows the period and the product", () => {
    renderAt("?period=2026-03&product=veltrix&compare=de");
    expect(screen.getByText(/Share is only known for markets/)).toBeVisible();
    expect(screen.getByTestId("radar-caption")).toHaveTextContent(
      /^Revenue: Germany \$[\d,]+\.$/,
    );
    expect(
      within(legend()).getByRole("link", { name: "Germany" }),
    ).toHaveAttribute("href", "?market=de&product=veltrix&period=2026-03");
  });

  it("writes compare to the URL without a history entry, keeping focus", async () => {
    const { onUrlUpdate, user } = renderAt("?compare=de");
    const france = screen.getByRole("checkbox", { name: "France" });
    await user.click(france);
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        queryString: "?compare=de,fr",
        options: expect.objectContaining({ history: "replace" }),
      }),
    );
    expect(france).toHaveFocus();
    expect(compared()).toEqual(["Germany", "France"]);
  });

  it("keeps the comparison in a link to the view already open, and drops it in a drill", () => {
    renderAt("?market=de&period=2026-05&compare=de,jp");
    const query = (name: string) =>
      new URLSearchParams(
        within(legend()).getByRole("link", { name }).getAttribute("href") ?? "",
      );
    expect(query("Germany").get("compare")).toBe("de,jp");
    expect(query("Japan").has("compare")).toBe(false);
  });

  it("names ids it can't compare", () => {
    renderAt("?compare=de,zz,eu");
    expect(
      screen.getByText(/Ignored from this link: compare “zz”, compare “eu”/),
    ).toBeVisible();
    expect(compared()).toEqual(["Germany"]);
  });
});
