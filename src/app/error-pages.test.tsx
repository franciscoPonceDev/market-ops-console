import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";
import GlobalError from "./global-error";
import NotFound from "./not-found";

// next/font only runs inside Next.
vi.mock("./fonts", () => ({ atkinson: { variable: "font-atkinson" } }));

const secret = new Error("database password is hunter2");

describe("error.tsx", () => {
  it("says what happened in plain words, never shows the error, and offers Try again", async () => {
    const retry = vi.fn();
    render(<ErrorPage error={secret} retry={retry} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeVisible();
    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("global-error.tsx", () => {
  it("brings its own html and body, with Try again, and never shows the error", () => {
    const html = renderToStaticMarkup(
      <GlobalError error={secret} retry={() => {}} />,
    );
    expect(html).toMatch(/^<html[ >]/);
    expect(html).toContain("<body");
    expect(html).toContain("Something went wrong");
    expect(html).toContain("Try again");
    expect(html).not.toContain("hunter2");
  });
});

describe("not-found.tsx", () => {
  it("says the page doesn't exist and links back to the console", () => {
    render(<NotFound />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Back to the console" }),
    ).toHaveAttribute("href", "/");
  });
});
