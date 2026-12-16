import { render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("smoke", () => {
  it("renders the home page heading", async () => {
    render(<NuqsTestingAdapter>{await Home()}</NuqsTestingAdapter>);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Market Operations Console",
      }),
    ).toBeInTheDocument();
  });

  it("intercepts fetch with MSW", async () => {
    const res = await fetch("http://localhost/api/ping");
    expect(await res.json()).toEqual({ ok: true });
  });
});
