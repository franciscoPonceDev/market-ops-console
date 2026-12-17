import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach } from "vitest";
import data from "@/data/data.json";
import type { ChatEvent } from "@/lib/schemas/chat";
import { DatasetSchema, type Dataset } from "@/lib/schemas/dataset";
import { manualChat } from "@/mocks/chat";
import { server } from "@/mocks/server";
import { Chat } from "./chat";

export const dataset = DatasetSchema.parse(data);

/** Registers a hand-driven chat endpoint for each test. */
export function withManualChat() {
  const state = { chat: manualChat() };
  beforeEach(() => {
    state.chat = manualChat();
    server.use(state.chat.handler);
  });
  return {
    exchange: (index = 0) =>
      waitFor(() => {
        const found = state.chat.exchanges[index];
        if (!found) throw new Error(`no request ${index}`);
        return found;
      }),
  };
}

export function renderChat(ds: Dataset = dataset) {
  return { user: userEvent.setup(), ...render(<Chat dataset={ds} />) };
}

export const input = () =>
  screen.getByRole("textbox", { name: "Ask about the portfolio" });

export async function ask(
  user: ReturnType<typeof userEvent.setup>,
  question: string,
) {
  await user.type(input(), `${question}{Enter}`);
}

export const token = (value: string): ChatEvent => ({ type: "token", value });

export const done = (
  overrides: Partial<Extract<ChatEvent, { type: "done" }>> = {},
): ChatEvent => ({
  type: "done",
  kind: "normal",
  citations: [],
  confidence: "high",
  ...overrides,
});
