import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CitationList } from "./citation-list";
import { dataset } from "./chat-test-utils";

describe("CitationList", () => {
  it("shows each source as a link with its real figures", () => {
    render(
      <CitationList
        dataset={dataset}
        citations={[
          { marketId: "de", period: "2026-03", label: "Germany, March dip" },
          { marketId: "de", period: "2026-05" },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "From the dataset" });
    const [march, may] = within(list).getAllByRole("listitem");
    if (!march || !may) throw new Error("missing items");

    const marchLink = within(march).getByRole("link");
    expect(marchLink).toHaveAttribute("href", "?market=de&period=2026-03");
    expect(marchLink).toHaveTextContent("Germany · Mar 2026");
    expect(marchLink).toHaveTextContent("$1.21M actual vs $1.31M forecast");
    expect(marchLink).toHaveTextContent("MoM −27.2% · YoY −31.0%");
    expect(within(march).queryByText("Off track")).toBeNull();

    const mayLink = within(may).getByRole("link");
    expect(mayLink).toHaveAttribute("href", "?market=de&period=2026-05");
    expect(mayLink).toHaveTextContent("Germany · May 2026");
    expect(mayLink).toHaveTextContent("$1.68M actual vs $1.82M forecast");
    expect(mayLink).toHaveTextContent("MoM +1.1% · YoY −9.7%");
    expect(within(may).getByText("Off track")).toBeVisible();
  });

  it("shows a dash where a change can't be computed", () => {
    render(
      <CitationList
        dataset={dataset}
        citations={[{ marketId: "de", period: "2024-06" }]}
      />,
    );
    expect(screen.getByRole("link")).toHaveTextContent(/MoM – · YoY/);
  });
});

describe("CitationList unresolved", () => {
  it("shows a plain item with the label and the reason, not a link", () => {
    render(
      <CitationList
        dataset={dataset}
        citations={[
          { marketId: "zz", label: "Atlantis revenue" },
          { productId: "nope" },
        ]}
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    const [first, second] = screen.getAllByRole("listitem");
    if (!first || !second) throw new Error("missing items");
    expect(first).toHaveTextContent("Couldn't match to the dataset");
    expect(first).toHaveTextContent("Atlantis revenue");
    expect(first).toHaveTextContent("No market “zz”");
    expect(second).toHaveTextContent("Couldn't match to the dataset");
    expect(second).toHaveTextContent("No product “nope”");
  });
});

describe("CitationList link clicks", () => {
  const citations = [{ marketId: "de", period: "2026-03" }];
  const setup = (search: string) => {
    window.history.replaceState(null, "", `/${search}`);
    const push = vi.spyOn(window.history, "pushState");
    render(<CitationList dataset={dataset} citations={citations} />);
    return { push, link: screen.getByRole("link") };
  };
  afterEach(() => vi.restoreAllMocks());

  it("pushes the selection into the URL, keeping other params", () => {
    const { push, link } = setup("?mode=exec&market=it");
    expect(fireEvent.click(link)).toBe(false);
    expect(push).toHaveBeenCalledExactlyOnceWith(
      null,
      "",
      "?mode=exec&market=de&period=2026-03",
    );
  });

  it("does nothing when the URL already shows it", () => {
    const { push, link } = setup("?market=de&period=2026-03");
    fireEvent.click(link);
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["a non-primary button", { button: 1 }],
  ])("leaves a click with %s to the browser", (_name, init) => {
    const { push, link } = setup("");
    // Checked after React's handler ran; preventing it here only silences jsdom's navigation.
    let prevented: boolean | undefined;
    document.addEventListener(
      "click",
      (event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      },
      { once: true },
    );
    fireEvent.click(link, init);
    expect(prevented).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});
