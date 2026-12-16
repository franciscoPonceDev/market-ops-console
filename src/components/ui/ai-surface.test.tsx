import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AiSurface } from "./ai-surface";

describe("AiSurface", () => {
  it("always shows the visible AI-generated label", () => {
    render(<AiSurface>Spain is below forecast.</AiSurface>);
    expect(screen.getByText("AI-generated")).toBeVisible();
    expect(screen.getByText("Spain is below forecast.")).toBeVisible();
  });
});
