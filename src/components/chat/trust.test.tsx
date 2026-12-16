import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ask,
  done,
  renderChat,
  token,
  withManualChat,
} from "./chat-test-utils";

const { exchange } = withManualChat();

describe("Confidence", () => {
  it.each([
    [
      "high",
      "High confidence",
      "The assistant rates this well supported by the data.",
    ],
    [
      "medium",
      "Medium confidence",
      "The assistant rates this partly supported. Check the sources.",
    ],
    [
      "low",
      "Low confidence",
      "The assistant rates this weakly supported. Check it before acting.",
    ],
  ] as const)(
    "shows %s inside the AI surface once the answer is done",
    async (confidence, label, line) => {
      const { user } = renderChat();
      await ask(user, "Q");
      const server = await exchange();
      server.send(token("An answer."));
      await screen.findByText("An answer.");
      expect(screen.queryByText(label)).toBeNull();

      server.send(done({ confidence }));
      const surface = screen.getByText("AI-generated").parentElement;
      expect(await screen.findByText(label)).toBeVisible();
      expect(surface).toContainElement(screen.getByText(label));
      expect(surface).toContainElement(screen.getByText(line));
    },
  );
});

describe("Low-confidence banner", () => {
  it("sits inside the AI surface only for kind low_confidence", async () => {
    const { user } = renderChat();
    await ask(user, "One");
    const first = await exchange();
    first.send(token("Normal answer."), done());
    await screen.findByText("High confidence");
    expect(
      screen.queryByText("Treat this as directional, not a firm answer."),
    ).toBeNull();

    await ask(user, "Two");
    const second = await exchange(1);
    second.send(
      token("Shaky answer."),
      done({ kind: "low_confidence", confidence: "low" }),
    );
    const banner = await screen.findByText(
      "Treat this as directional, not a firm answer.",
    );
    const surface = screen.getAllByText("AI-generated")[1]?.parentElement;
    expect(surface).toContainElement(banner);
  });
});
