import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QUESTION_MAX_LENGTH } from "@/lib/schemas/chat";
import { Composer } from "./composer";

describe("Composer placeholder", () => {
  it("shows 'Ask about the portfolio' while the accessible name stays the label", () => {
    render(
      <Composer
        busy={false}
        onAsk={() => {}}
        onStop={() => {}}
        onSettle={() => {}}
      />,
    );
    const input = screen.getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    expect(input).toHaveAttribute("placeholder", "Ask about the portfolio");
    // The name comes from the label, which is still there.
    expect(document.querySelector('label[for="chat-input"]')).toHaveTextContent(
      "Ask about the portfolio",
    );
    expect(input).toHaveClass("placeholder:text-muted");
  });

  it("stops at the longest question the server takes", () => {
    render(
      <Composer
        busy={false}
        onAsk={() => {}}
        onStop={() => {}}
        onSettle={() => {}}
      />,
    );
    expect(
      screen.getByRole("textbox", { name: "Ask about the portfolio" }),
    ).toHaveAttribute("maxlength", String(QUESTION_MAX_LENGTH));
  });
});
