import preview from "../../../.storybook/preview";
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
