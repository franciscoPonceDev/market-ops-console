import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VIEW_HEADING_ID } from "@/lib/view-heading";
import { InPlaceLink } from "./in-place-link";

function setup(search: string, withHeading = true) {
  window.history.replaceState(null, "", `/${search}`);
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
  render(
    <>
      {withHeading ? <h2 id={VIEW_HEADING_ID}>View</h2> : null}
      <InPlaceLink href="?market=de&period=2026-03">Germany</InPlaceLink>
    </>,
  );
  return { scroll, link: screen.getByRole("link", { name: "Germany" }) };
}

describe("InPlaceLink scrolling", () => {
  afterEach(() => vi.restoreAllMocks());

  it("scrolls the view heading into view after a plain click", () => {
    const { scroll, link } = setup("");
    fireEvent.click(link);
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: "nearest" });
    expect(scroll.mock.contexts[0]).toBe(
      screen.getByRole("heading", { name: "View" }),
    );
  });

  it("scrolls even when the URL already matched", () => {
    const { scroll, link } = setup("?market=de&period=2026-03");
    fireEvent.click(link);
    expect(scroll).toHaveBeenCalledOnce();
  });

  it("does nothing when there is no view heading", () => {
    const { scroll, link } = setup("", false);
    fireEvent.click(link);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("leaves a modified click to the browser without scrolling", () => {
    const { scroll, link } = setup("");
    document.addEventListener("click", (e) => e.preventDefault(), {
      once: true,
    });
    fireEvent.click(link, { ctrlKey: true });
    expect(scroll).not.toHaveBeenCalled();
  });
});

describe("InPlaceLink focus when the URL already matches", () => {
  afterEach(() => vi.restoreAllMocks());

  const clickFocused = (search: string, linkTop: number) => {
    window.history.replaceState(null, "", `/${search}`);
    render(
      <>
        <h2 id={VIEW_HEADING_ID} tabIndex={-1}>
          View
        </h2>
        <InPlaceLink href="?market=de&period=2026-03">Germany</InPlaceLink>
      </>,
    );
    const link = screen.getByRole("link", { name: "Germany" });
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, linkTop, 50, 20),
    );
    link.focus();
    fireEvent.click(link);
    return { link, heading: screen.getByRole("heading", { name: "View" }) };
  };
  const same = "?market=de&period=2026-03";

  it("moves focus to the view heading when scrolling left the link off-screen", () => {
    const { heading } = clickFocused(same, window.innerHeight + 100);
    expect(heading).toHaveFocus();
  });

  it("keeps focus on a link that is still on screen", () => {
    const { link } = clickFocused(same, 0);
    expect(link).toHaveFocus();
  });

  it("leaves focus to the dashboard when the URL changes", () => {
    const { link } = clickFocused("", window.innerHeight + 100);
    expect(link).toHaveFocus();
  });
});
