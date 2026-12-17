import { useState } from "react";
import { summariseLive } from "@/lib/live/summary";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import type { LiveState } from "./use-live";

/** Fewest ticks between two spoken changes: 3 ticks of 5 seconds is 15 seconds. */
export const MIN_TICKS_BETWEEN = 3;

export const FAILED_MESSAGE = "Couldn't get the latest figures. Trying again.";
export const BACK_MESSAGE = "Live figures are back.";

type Announcement = {
  view: string;
  /** What the next change is measured against: the figures at the last announcement. */
  baseline: Dataset;
  seenTick: number;
  lastTick: number | null;
  wasFailing: boolean;
  message: string;
};

type Input = {
  state: LiveState;
  published: Dataset;
  live: Dataset;
  tick: number;
  failing: boolean;
  node: Node;
  rules: AlertRule[];
};

const fresh = (baseline: Dataset, view: string): Announcement => ({
  view,
  baseline,
  seenTick: 0,
  lastTick: null,
  wasFailing: false,
  message: "",
});

/** The next record; the same object when nothing changed. */
function advance(record: Announcement, input: Input): Announcement {
  const { state, published, live, tick, failing, node, rules } = input;
  const view = JSON.stringify(node);
  if (state === "off")
    return record.baseline === published &&
      record.view === view &&
      record.seenTick === 0 &&
      record.message === "" &&
      !record.wasFailing
      ? record
      : fresh(published, view);
  // A new view starts a new comparison, and says nothing about it.
  if (record.view !== view)
    return {
      ...record,
      view,
      baseline: live,
      seenTick: tick,
      message: record.wasFailing ? record.message : "",
    };
  const failingNow = state === "live" && failing;
  if (failingNow !== record.wasFailing)
    return {
      ...record,
      wasFailing: failingNow,
      seenTick: tick,
      message: failingNow
        ? FAILED_MESSAGE
        : state === "live"
          ? BACK_MESSAGE
          : "",
    };
  if (tick === record.seenTick) return record;
  const text = summariseLive(record.baseline, live, node, rules);
  const due =
    record.lastTick === null || tick - record.lastTick >= MIN_TICKS_BETWEEN;
  return text && due
    ? {
        ...record,
        baseline: live,
        seenTick: tick,
        lastTick: tick,
        message: text,
      }
    : { ...record, seenTick: tick };
}

/** What the live line says: a change that matters, or that the figures stopped or came back. */
export function useAnnouncement(input: Input): string {
  const [record, setRecord] = useState(() =>
    fresh(input.published, JSON.stringify(input.node)),
  );
  const next = advance(record, input);
  if (next !== record) setRecord(next);
  return next.message;
}
