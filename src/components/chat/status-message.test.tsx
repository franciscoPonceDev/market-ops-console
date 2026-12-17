import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ask,
  done,
  renderChat,
  token,
  withManualChat,
} from "./chat-test-utils";

const { exchange } = withManualChat();
const status = () => screen.getByRole("status");
const de = { marketId: "de", period: "2026-03" };

describe("Status message", () => {
  it("is one empty status outside the conversation region while idle", () => {
    renderChat();
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(status()).toHaveTextContent("");
    expect(status()).toHaveClass("sr-only");
    expect(
      screen.getByRole("region", { name: "Conversation" }),
    ).not.toContainElement(status());
  });

  it("says working until the answer is done and never carries answer text", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    const server = await exchange();
    expect(status()).toHaveTextContent("Working on it…");

    server.send(token("Secret"));
    await screen.findByText("Secret");
    server.send(token(" answer text"));
    await screen.findByText("Secret answer text");
    expect(status().textContent).toBe("Working on it…");

    server.send(done({ citations: [de, de, de, de] }));
    await screen.findByText("High confidence");
    expect(status().textContent).toBe(
      "Answer ready. High confidence. 4 sources.",
    );
  });

  it.each([
    [[], "medium", "Answer ready. Medium confidence. No sources."],
    [[de], "low", "Answer ready. Low confidence. 1 source."],
  ] as const)("counts sources: %j", async (citations, confidence, message) => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send(
      token("A."),
      done({ citations: [...citations], confidence }),
    );
    await waitFor(() => expect(status().textContent).toBe(message));
  });

  it("says when it can't answer", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send(
      token("No."),
      done({ kind: "abstain", confidence: "low" }),
    );
    await screen.findByText("The data covers Jun 2024 to May 2026.");
    expect(status().textContent).toBe("Can't answer from this data.");
  });

  it("says stopped", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    await exchange();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(status().textContent).toBe("Stopped.");
  });

  it("says why it failed", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send({ type: "error", message: "Backend exploded" });
    await screen.findByText("Couldn't get an answer");
    expect(status().textContent).toBe(
      "Couldn't get an answer. Backend exploded",
    );
  });
});
