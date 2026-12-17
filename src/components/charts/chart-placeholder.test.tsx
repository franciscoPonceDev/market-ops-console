import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ChartPlaceholder } from "./chart-placeholder";

it("keeps the loading text out of the pulsing block, so it never fades", () => {
  render(<ChartPlaceholder />);
  expect(
    screen.getByText("Loading chart…").closest('[class*="animate-pulse"]'),
  ).toBeNull();
});

it("takes the height it is given", () => {
  const { container } = render(<ChartPlaceholder style={{ height: 240 }} />);
  expect(container.firstElementChild).toHaveStyle({ height: "240px" });
});
