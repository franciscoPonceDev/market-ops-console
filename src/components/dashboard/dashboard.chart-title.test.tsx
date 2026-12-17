import { render, screen } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

const renderAt = (searchParams: string) =>
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams }),
  });

describe("The revenue chart's title", () => {
  it.each([
    ["", "Revenue, Portfolio"],
    ["?market=de", "Revenue, Germany"],
  ])("is a level 3 heading at %s, with the text unchanged", (search, name) => {
    renderAt(search);
    expect(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
  });

  it("adds no level 2 heading", () => {
    renderAt("");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });
});
