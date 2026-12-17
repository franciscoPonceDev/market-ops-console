import { render } from "@testing-library/react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import ErrorPage from "./error";
import GlobalError from "./global-error";

// next/font only runs inside Next.
vi.mock("./fonts", () => ({ atkinson: { variable: "font-atkinson" } }));
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

// What Next hands over for a failure on the server: a generic error that carries a digest.
const failure = Object.assign(new Error("hidden"), { digest: "d1g3st" });

describe("error pages reporting", () => {
  it("error.tsx reports with the digest", () => {
    vi.mocked(reportError).mockClear();
    render(<ErrorPage error={failure} retry={() => {}} />);
    expect(reportError).toHaveBeenCalledWith("Page failed", failure, {
      digest: "d1g3st",
    });
  });

  it("error.tsx reports a thrown value that has no digest", () => {
    vi.mocked(reportError).mockClear();
    render(<ErrorPage error="text" retry={() => {}} />);
    expect(reportError).toHaveBeenCalledWith("Page failed", "text", {
      digest: undefined,
    });
  });

  it("global-error.tsx reports with the digest", async () => {
    vi.mocked(reportError).mockClear();
    const root = createRoot(document);
    await act(async () =>
      root.render(<GlobalError error={failure} retry={() => {}} />),
    );
    expect(reportError).toHaveBeenCalledWith("Document failed", failure, {
      digest: "d1g3st",
    });
    await act(async () => root.unmount());
  });
});
