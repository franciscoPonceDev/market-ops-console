import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DrillBreadcrumb } from "./drill-breadcrumb";

describe("DrillBreadcrumb", () => {
  it("links ancestors and marks the last item as the current page", () => {
    render(
      <DrillBreadcrumb
        items={[
          { label: "Portfolio", href: "/" },
          { label: "Europe", href: "/?region=eu" },
          { label: "Spain" },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toBeVisible();
    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Europe" })).toHaveAttribute(
      "href",
      "/?region=eu",
    );
    expect(
      screen.queryByRole("link", { name: "Spain" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Spain")).toHaveAttribute("aria-current", "page");
  });

  it("renders a single item as the current page", () => {
    render(<DrillBreadcrumb items={[{ label: "Portfolio" }]} />);
    expect(screen.getByText("Portfolio")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
