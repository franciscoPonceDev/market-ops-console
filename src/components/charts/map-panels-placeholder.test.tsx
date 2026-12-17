import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MapPanelsPlaceholder } from "./map-panels-placeholder";

it("keeps the loading text out of the pulsing block, so it never fades", () => {
  render(<MapPanelsPlaceholder inset />);
  expect(
    screen.getByText("Loading map…").closest('[class*="animate-pulse"]'),
  ).toBeNull();
});
