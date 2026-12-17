import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ask,
  dataset,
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

describe("Low-confidence banner and confidence level", () => {
  it.each([
    ["normal", "low", "Low confidence", false],
    ["low_confidence", "medium", "Medium confidence", true],
  ] as const)(
    "a %s answer with %s confidence decides the banner by kind",
    async (kind, confidence, label, shown) => {
      const { user } = renderChat();
      await ask(user, "Q");
      (await exchange()).send(token("Text."), done({ kind, confidence }));
      await screen.findByText(label);
      expect(
        screen.queryAllByText("Treat this as directional, not a firm answer."),
      ).toHaveLength(shown ? 1 : 0);
    },
  );
});

describe("No sources", () => {
  it.each(["normal", "low_confidence"] as const)(
    "says so for a %s answer without citations, outside the AI surface",
    async (kind) => {
      const { user } = renderChat();
      await ask(user, "Q");
      (await exchange()).send(token("Text."), done({ kind }));
      const note = await screen.findByText("No sources cited.");
      expect(
        screen.getByText("AI-generated").parentElement,
      ).not.toContainElement(note);
    },
  );
});

describe("Abstain", () => {
  it("keeps the text in the AI surface and adds a notice built from the dataset's periods", async () => {
    const shifted = {
      ...dataset,
      meta: {
        ...dataset.meta,
        periods: ["2023-01", "2023-02"],
        latestPeriod: "2023-02",
      },
    };
    const { user } = renderChat(shifted);
    await ask(user, "Q");
    (await exchange()).send(
      token("I can't answer that."),
      done({ kind: "abstain", confidence: "low" }),
    );

    const heading = await screen.findByRole("heading", {
      name: "Can't answer from this data",
    });
    expect(
      screen.getByText("The data covers Jan 2023 to Feb 2023."),
    ).toBeVisible();
    const surface = screen.getByText("AI-generated").parentElement;
    expect(surface).toContainElement(screen.getByText("I can't answer that."));
    expect(surface).not.toContainElement(heading);
    expect(screen.queryByText(/confidence/i)).toBeNull();
    expect(screen.queryByText("No sources cited.")).toBeNull();
  });

  it("names the real dataset's range", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send(
      token("No."),
      done({ kind: "abstain", confidence: "low" }),
    );
    expect(
      await screen.findByText("The data covers Jun 2024 to May 2026."),
    ).toBeVisible();
  });
});

describe("Sources", () => {
  it("lists the citations outside the AI surface", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send(
      token("Text."),
      done({ citations: [{ marketId: "de", period: "2026-03" }] }),
    );
    const link = await screen.findByRole("link", { name: /Germany/ });
    expect(
      screen.getByRole("list", { name: "From the dataset" }),
    ).toContainElement(link);
    expect(screen.getByText("AI-generated").parentElement).not.toContainElement(
      link,
    );
    expect(screen.queryByText("No sources cited.")).toBeNull();
  });
});
