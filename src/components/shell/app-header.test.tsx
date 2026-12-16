import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./app-header";

describe("AppHeader", () => {
  it("has the product title, the controls and the search slot", () => {
    render(<AppHeader search={<button>Find</button>}>controls</AppHeader>);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Market Operations Console",
      }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Find" })).toBeVisible();
    expect(screen.getByText("controls")).toBeVisible();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });
});
