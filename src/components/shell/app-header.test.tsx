import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./app-header";

describe("AppHeader", () => {
  it("has the product title and a disabled Search markets button", () => {
    render(<AppHeader>controls</AppHeader>);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Market Operations Console",
      }),
    ).toBeVisible();
    const search = screen.getByRole("button", { name: "Search markets" });
    expect(search).toBeDisabled();
    expect(search.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("controls")).toBeVisible();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });
});
