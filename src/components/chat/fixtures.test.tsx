import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import fixtures from "@/data/fixtures.json";
import { ask, renderChat } from "./chat-test-utils";

const all = [fixtures.default, ...fixtures.fixtures];
const answerOf = (id: string) => {
  const fixture = all.find((f) => f.id === id);
  if (!fixture) throw new Error(`no fixture ${id}`);
  return fixture.answer.text.split(/\n\s*\n/).map((p) => p.trim());
};

async function finished(question: string) {
  const { user } = renderChat();
  await ask(user, question);
  const surface = (await screen.findByText("AI-generated")).parentElement;
  if (!surface) throw new Error("no surface");
  return surface;
}

const sourceCount = () =>
  within(screen.getByRole("list", { name: "From the dataset" })).getAllByRole(
    "listitem",
  ).length;

describe("every fixture reaches its state", () => {
  it.each([
    [
      "at-risk",
      "Which markets are at risk this quarter, and why?",
      "High confidence",
      4,
    ],
    [
      "germany-dip",
      "Why did Germany's revenue dip in March 2026?",
      "High confidence",
      3,
    ],
    [
      "apac-vs-europe",
      "Compare APAC and Europe on growth and forecast attainment",
      "Medium confidence",
      4,
    ],
    ["summary-long", "Give me a full summary", "Medium confidence", 6],
  ] as const)(
    "%s: answer, confidence and sources",
    async (id, question, confidence, sources) => {
      const surface = await finished(question);
      await screen.findByText(confidence);
      expect(
        within(surface)
          .getAllByText(/./, { selector: "p" })
          .map((p) => p.textContent)
          .filter((t) => answerOf(id).includes(t ?? "")),
      ).toEqual(answerOf(id));
      expect(sourceCount()).toBe(sources);
      expect(
        screen.queryByText("Treat this as directional, not a firm answer."),
      ).toBeNull();
    },
  );

  it("forecast-miss: low-confidence banner with sources", async () => {
    const surface = await finished(
      "What's driving the portfolio's forecast miss?",
    );
    await screen.findByText("Low confidence");
    expect(
      within(surface).getByText(answerOf("forecast-miss")[0] ?? ""),
    ).toBeVisible();
    expect(
      within(surface).getByText(
        "Treat this as directional, not a firm answer.",
      ),
    ).toBeVisible();
    expect(sourceCount()).toBe(3);
  });

  it("default: low-confidence banner and no sources", async () => {
    const surface = await finished("hello");
    await screen.findByText("Low confidence");
    expect(
      within(surface).getByText(answerOf("default")[0] ?? ""),
    ).toBeVisible();
    expect(
      within(surface).getByText(
        "Treat this as directional, not a firm answer.",
      ),
    ).toBeVisible();
    expect(screen.getByText("No sources cited.")).toBeVisible();
  });

  it("next-year: abstains with the data range", async () => {
    const surface = await finished("Will sales grow next year?");
    await screen.findByRole("heading", { name: "Can't answer from this data" });
    expect(
      within(surface).getByText(answerOf("next-year")[0] ?? ""),
    ).toBeVisible();
    expect(
      screen.getByText("The data covers Jun 2024 to May 2026."),
    ).toBeVisible();
    expect(screen.queryByText(/confidence/i)).toBeNull();
  });

  it("error: error card with the fixture's message and Retry", async () => {
    const { user } = renderChat();
    await ask(user, "Force error (demo)");
    expect(await screen.findByText("Couldn't get an answer")).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Conversation" })).getByText(
        /Simulated upstream failure/,
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(screen.queryByText("AI-generated")).toBeNull();
  });
});
