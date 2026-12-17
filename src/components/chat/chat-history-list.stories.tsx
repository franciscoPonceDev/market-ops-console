import { userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import type { SavedChat } from "@/lib/schemas/chat-history";
import { ChatHistoryList } from "./chat-history-list";

const chat = (id: string, updatedAt: number, question: string): SavedChat => ({
  id,
  updatedAt,
  turns: [{ id: 0, question, text: "An answer.", status: "aborted" }],
});

const chats = [
  chat("a", Date.UTC(2026, 11, 17, 14, 5), "Why did Germany dip?"),
  chat("b", Date.UTC(2026, 11, 16, 9, 30), "Which markets are at risk?"),
  chat(
    "c",
    Date.UTC(2026, 11, 15, 18, 2),
    "A question with an extraordinarilylongwordthatmustwrapinsteadofspilling out of the panel",
  ),
];

const meta = preview.meta({
  title: "Chat/History",
  component: ChatHistoryList,
  args: {
    chats,
    headingRef: { current: null },
    onOpen: () => undefined,
    onDelete: () => undefined,
    onDeleteAll: () => undefined,
    onBack: () => undefined,
  },
  decorators: [
    (Story) => (
      <div className="w-70">
        <Story />
      </div>
    ),
  ],
});

export const Filled = meta.story({});

export const Empty = meta.story({ args: { chats: [] } });

export const Confirming = meta.story({
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Delete all" }),
    );
  },
});
