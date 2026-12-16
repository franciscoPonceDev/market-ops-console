import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./card";

describe("Card", () => {
  it("renders its title as an h2 with the given id", () => {
    render(
      <Card title="Europe" titleId="region-eu">
        body
      </Card>,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "Europe" });
    expect(heading).toHaveAttribute("id", "region-eu");
    expect(screen.getByText("body")).toBeVisible();
  });
});
