import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { useViewParams } from "@/lib/use-view-params";
import { Dashboard } from "./dashboard";

const SITE = "Market Operations Console";

/** Stands for Back and Forward, which change the URL from outside the dashboard. */
function Navigate() {
  const [, setParams] = useViewParams();
  return (
    <>
      <button type="button" onClick={() => void setParams({ market: "de" })}>
        To Germany
      </button>
      <button type="button" onClick={() => void setParams({ market: null })}>
        To portfolio
      </button>
    </>
  );
}

const draw = (searchParams: string) =>
  render(
    <>
      <Navigate />
      <Dashboard dataset={dataset} />
    </>,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true, searchParams }) },
  );

describe("the document title", () => {
  beforeEach(() => {
    document.title = SITE;
  });

  it("names the view, in the words of its heading", async () => {
    draw("?market=de");
    const heading = await screen.findByRole("heading", { level: 2 });
    expect(document.title).toBe(`${heading.textContent} · ${SITE}`);
    expect(document.title).toContain("Germany");
  });

  it("is the plain name for the portfolio", async () => {
    draw("");
    await screen.findByRole("heading", { level: 2 });
    expect(document.title).toBe(SITE);
  });

  it("follows the URL, as Back and Forward change it", async () => {
    draw("");
    await screen.findByRole("heading", { level: 2, name: /^Portfolio/ });
    await userEvent.click(screen.getByRole("button", { name: "To Germany" }));
    await screen.findByRole("heading", { level: 2, name: /^Germany/ });
    expect(document.title).toContain("Germany");
    await userEvent.click(screen.getByRole("button", { name: "To portfolio" }));
    await screen.findByRole("heading", { level: 2, name: /^Portfolio/ });
    expect(document.title).toBe(SITE);
  });
});
