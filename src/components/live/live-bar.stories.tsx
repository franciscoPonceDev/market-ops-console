import { fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { LiveBar } from "./live-bar";

const meta = preview.meta({
  title: "Live/Live bar",
  component: LiveBar,
  args: {
    state: "off",
    latestPeriod: "2026-05",
    message: "",
    onGoLive: fn(),
    onPause: fn(),
    onTurnOff: fn(),
  },
});

export const Off = meta.story({});

export const Live = meta.story({ args: { state: "live" } });

export const Paused = meta.story({ args: { state: "paused" } });

export const PausedBeforeFigures = meta.story({
  args: { state: "paused", hasFigures: false },
});

export const WithChange = meta.story({
  args: {
    state: "live",
    message:
      "May 2026: Brazil is now above forecast. Revenue is up 1.2% to $22.85M.",
  },
});

export const Failing = meta.story({
  args: {
    state: "live",
    message: "Couldn't get the latest figures. Trying again.",
  },
});

export const Dark = meta.story({
  args: { state: "live", message: "May 2026: Brazil is now above forecast." },
  globals: { theme: "dark" },
});
