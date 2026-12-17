import { userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Badge } from "@/components/ui/badge";
import { Composer } from "./composer";

const meta = preview.meta({
  title: "Chat/Composer",
  component: Composer,
  args: {
    busy: false,
    onAsk: () => undefined,
    onStop: () => undefined,
    onSettle: () => undefined,
  },
});

export const Idle = meta.story({});

export const Busy = meta.story({ args: { busy: true } });

export const WithChip = meta.story({
  args: {
    chip: <Badge>Answering about: Portfolio · May 2026</Badge>,
  },
});

/** The narrowest the panel goes. */
export const NarrowPanel = meta.story({
  args: { chip: <Badge>Answering about: Germany · Mar 2026</Badge> },
  decorators: [
    (Story) => (
      <div className="w-70">
        <Story />
      </div>
    ),
  ],
});

/** Grows with the text, up to about six lines, then scrolls. */
export const LongText = meta.story({
  args: { chip: <Badge>Answering about: Portfolio · May 2026</Badge> },
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole("textbox", {
      name: "Ask about the portfolio",
    });
    await userEvent.type(
      box,
      "A long question\nthat goes over\nseveral lines\nso the box\nhas to grow\nand then\nscroll after\nsix of them",
    );
  },
});
