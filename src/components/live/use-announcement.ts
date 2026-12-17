import { useState } from "react";
import { summariseLive } from "@/lib/live/summary";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import type { LiveState } from "./use-live";

/** Fewest ticks between two spoken changes: 3 ticks of 5 seconds is 15 seconds. */
const MIN_TICKS_BETWEEN = 3;

const FAILED_MESSAGE = "Couldn't get the latest figures. Trying again.";
const BACK_MESSAGE = "Live figures are back.";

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
  const { state, live, tick, failing, node, rules } = input;
  const view = JSON.stringify(node);
  // A new view starts a new comparison, and says nothing about it.
  if (record.view !== view)
    return {
      ...record,
      view,
      baseline: live,
      seenTick: tick,
      message: record.wasFailing ? record.message : "",
    };
  if (failing !== record.wasFailing)
    return {
      ...record,
      wasFailing: failing,
      seenTick: tick,
      message: failing ? FAILED_MESSAGE : state === "live" ? BACK_MESSAGE : "",
    };
  if (tick === record.seenTick) return record;
  const due =
    record.lastTick === null || tick - record.lastTick >= MIN_TICKS_BETWEEN;
  const text = due ? summariseLive(record.baseline, live, node, rules) : null;
  return text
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
  // Nothing is kept while off, so each Go live starts clean.
  const [record, setRecord] = useState<Announcement | null>(null);
  const next =
    input.state === "off"
      ? null
      : advance(
          record ?? fresh(input.published, JSON.stringify(input.node)),
          input,
        );
  if (next !== record) setRecord(next);
  return next?.message ?? "";
}
