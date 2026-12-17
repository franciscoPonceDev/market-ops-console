import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { HomeView } from "./home-view";

const heat = vi.hoisted(() => ({ broken: true }));

vi.mock("@/components/charts/heat-map", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/components/charts/heat-map")>();
  return {
    ...original,
    HeatMap: (props: Parameters<typeof original.HeatMap>[0]) => {
      if (heat.broken) throw new Error("heat map secret");
      return original.HeatMap(props);
    },
  };
});

afterEach(() => {
  heat.broken = true;
});

describe("A card that throws", () => {
  it("shows its message while the other cards and the chat still work, and Try again recovers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<HomeView dataset={dataset} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: "" }),
    });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't show this card.");
    expect(screen.queryByText(/heat map secret/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Heat map" }),
    ).toBeVisible();

    // The neighbours and the chat carry on.
    expect(
      screen.getByRole("heading", { level: 3, name: "Markets map" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 3, name: "Alerts" }),
    ).toBeVisible();
    const chat = screen.getByRole("complementary", { name: "Assistant" });
    expect(within(chat).getByRole("button", { name: "Send" })).toBeVisible();
    expect(
      within(chat).getByRole("list", { name: "Suggested questions" }),
    ).toBeVisible();

    heat.broken = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("group", { name: "Change shown" }),
    ).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.body).not.toHaveFocus();
  });

  it("shows again when the reader moves to a view where it works", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<HomeView dataset={dataset} />, {
      wrapper: withNuqsTestingAdapter({ searchParams: "", hasMemory: true }),
    });
    await screen.findByRole("alert");
    heat.broken = false;
    await userEvent.click(screen.getByRole("radio", { name: "Analyst" }));
    expect(
      await screen.findByRole("group", { name: "Change shown" }),
    ).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
