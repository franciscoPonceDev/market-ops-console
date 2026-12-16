import { render, screen } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

const renderAt = (searchParams: string) =>
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams }),
  });

describe("Dashboard", () => {
  it("names the view and month in an h2", () => {
    renderAt("?market=de&period=2026-03");
    expect(
      screen.getByRole("heading", { level: 2, name: "Germany, Mar 2026" }),
    ).toBeInTheDocument();
  });

  it("shows the portfolio at the latest month for an empty URL", () => {
    renderAt("");
    expect(
      screen.getByRole("heading", { level: 2, name: "Portfolio, May 2026" }),
    ).toBeInTheDocument();
  });

  it("falls back to the portfolio for an unknown market", () => {
    renderAt("?market=zz");
    expect(
      screen.getByRole("heading", { level: 2, name: "Portfolio, May 2026" }),
    ).toBeInTheDocument();
  });
});
