import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./card";

describe("Card heading level", () => {
  it("renders the title at the given level", () => {
    render(
      <Card title="Europe" titleId="region-eu" level={3}>
        body
      </Card>,
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Europe" }),
    ).toHaveAttribute("id", "region-eu");
  });
});
