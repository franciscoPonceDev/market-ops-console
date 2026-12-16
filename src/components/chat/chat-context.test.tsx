import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NuqsAdapter } from "nuqs/adapters/react";
import { beforeEach, describe, expect, it } from "vitest";
import { Chat } from "./chat";
import { ask, dataset, input, withManualChat } from "./chat-test-utils";
import { ContextChip } from "./context-chip";

const { exchange } = withManualChat();

beforeEach(() => window.history.replaceState(null, "", "/"));

/** Moves to another view, as Back does. */
const visit = (search: string) =>
  act(() => {
    window.history.pushState(null, "", search);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

function setup() {
  const user = userEvent.setup();
  render(
    <Chat dataset={dataset} contextChip={<ContextChip dataset={dataset} />} />,
    { wrapper: NuqsAdapter },
  );
  return user;
}

describe("Chat view context", () => {
  it("sends the view in the URL with the question", async () => {
    window.history.replaceState(null, "", "?market=de&period=2026-03");
    const user = setup();
    await ask(user, "Why?");
    expect((await exchange()).context).toEqual({
      marketId: "de",
      period: "2026-03",
    });
  });

  it("retries with the view the question was asked from", async () => {
    window.history.replaceState(null, "", "?market=de");
    const user = setup();
    await ask(user, "Why?");
    (await exchange()).send({ type: "error", message: "boom" });
    const retry = await screen.findByRole("button", { name: "Retry" });

    await visit("?market=fr");
    await user.click(retry);
    expect((await exchange(1)).context).toEqual({
      marketId: "de",
      period: "2026-05",
    });
  });

  it("says what the next question is about, and follows the view", async () => {
    const user = setup();
    expect(
      screen.getByText("Answering about: Portfolio · May 2026"),
    ).toBeVisible();

    await visit("?market=de&period=2026-03");
    expect(
      screen.getByText("Answering about: Germany · Mar 2026"),
    ).toBeVisible();
    await ask(user, "Why?");
    expect((await exchange()).context?.marketId).toBe("de");
  });

  it("keeps each question labelled with the view it was asked from", async () => {
    window.history.replaceState(null, "", "?market=de&period=2026-03");
    const user = setup();
    await ask(user, "Why?");
    await exchange();

    await visit("?market=fr");
    expect(screen.getByRole("article")).toHaveTextContent(
      "Asked about: Germany · Mar 2026",
    );
  });

  it("describes the input with what it's about", () => {
    setup();
    expect(input()).toHaveAccessibleDescription(
      "Answering about: Portfolio · May 2026",
    );
  });

  it("leaves the input undescribed without a chip", () => {
    render(<Chat dataset={dataset} />);
    expect(input()).not.toHaveAttribute("aria-describedby");
  });
});
