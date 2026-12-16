import type { Ramp, StepIndex } from "@/lib/kpi-scale";

// Whole class names, so Tailwind finds them. A built-up name would be missed.
const BG: Record<string, string> = {
  "seq-1": "bg-seq-1",
  "seq-2": "bg-seq-2",
  "seq-3": "bg-seq-3",
  "seq-4": "bg-seq-4",
  "seq-5": "bg-seq-5",
  "div-1": "bg-div-1",
  "div-2": "bg-div-2",
  "div-3": "bg-div-3",
  "div-4": "bg-div-4",
  "div-5": "bg-div-5",
  "div-6": "bg-div-6",
  "div-7": "bg-div-7",
};

const FILL: Record<string, string> = {
  "seq-1": "fill-seq-1",
  "seq-2": "fill-seq-2",
  "seq-3": "fill-seq-3",
  "seq-4": "fill-seq-4",
  "seq-5": "fill-seq-5",
  "div-1": "fill-div-1",
  "div-2": "fill-div-2",
  "div-3": "fill-div-3",
  "div-4": "fill-div-4",
  "div-5": "fill-div-5",
  "div-6": "fill-div-6",
  "div-7": "fill-div-7",
};

export const swatchClass = (ramp: Ramp, step: StepIndex) =>
  BG[`${ramp}-${step}`] ?? "";

export const fillClass = (ramp: Ramp, step: StepIndex) =>
  FILL[`${ramp}-${step}`] ?? "";

const TEXT: Record<string, string> = {
  "div-1": "text-div-1-text",
  "div-2": "text-div-2-text",
  "div-3": "text-div-3-text",
  "div-4": "text-div-4-text",
  "div-5": "text-div-5-text",
  "div-6": "text-div-6-text",
  "div-7": "text-div-7-text",
};

/** Text that reads on the step's own colour. Only the diverging ramp has text tokens. */
export const textClass = (ramp: Ramp, step: StepIndex) =>
  TEXT[`${ramp}-${step}`] ?? "text-ink";
