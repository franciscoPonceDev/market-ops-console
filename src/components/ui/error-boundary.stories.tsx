import { expect, userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { ErrorBoundary } from "./error-boundary";

function Broken(): never {
  throw new Error("An internal detail the reader should never see");
}

function Lost(): never {
  const error = new Error("Failed to load chunk /_next/static/chunks/x.js");
  error.name = "ChunkLoadError";
  throw error;
}

const meta = preview.meta({
  title: "UI/Error boundary",
  component: ErrorBoundary,
  // React logs what the boundary catches; that is the point of these stories.
  parameters: { a11y: { test: "error" } },
});

/** A card with a title keeps it above the message. */
export const Card = meta.story({
  render: () => (
    <ErrorBoundary title="Heat map" titleId="heat-map-error">
      <Broken />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Couldn't show this card.",
    );
    await expect(
      canvas.getByRole("heading", { name: "Heat map" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/internal detail/)).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(canvas.getByRole("alert")).toBeVisible();
  },
});

export const NoTitle = meta.story({
  render: () => (
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>
  ),
});

/** Code that failed to download needs a new page. */
export const ReloadPage = meta.story({
  render: () => (
    <ErrorBoundary title="Figures by month" titleId="figures-error">
      <Lost />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Reload page" }),
    ).toBeVisible();
  },
});

export const Inline = meta.story({
  render: () => (
    <ErrorBoundary variant="inline">
      <Broken />
    </ErrorBoundary>
  ),
});

export const Dark = meta.story({
  render: () => (
    <ErrorBoundary title="Heat map" titleId="heat-map-error-dark">
      <Broken />
    </ErrorBoundary>
  ),
  globals: { theme: "dark" },
});
