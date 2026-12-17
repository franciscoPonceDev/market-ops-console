import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VercelSpeedInsights } from "./vercel-speed-insights";

vi.mock("@vercel/speed-insights/next", () => ({
  SpeedInsights: () => <p>speed insights</p>,
}));

afterEach(() => vi.unstubAllEnvs());

describe("VercelSpeedInsights", () => {
  it("renders Speed Insights on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    const { getByText } = render(VercelSpeedInsights());
    expect(getByText("speed insights")).toBeInTheDocument();
  });

  it("renders nothing anywhere else, where its script would 404", () => {
    vi.stubEnv("VERCEL", "");
    expect(VercelSpeedInsights()).toBeNull();
  });
});
