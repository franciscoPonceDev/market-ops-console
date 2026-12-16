"use client";

import { toViewContext, viewContextLabel } from "@/lib/chat/view-context";
import type { Dataset } from "@/lib/schemas/dataset";
import { useViewParams } from "@/lib/use-view-params";

const CHIP =
  "w-fit rounded-control border border-line px-2 text-caption font-medium text-muted";

/** What the next question will be about. */
export function ContextChip({ dataset }: { dataset: Dataset }) {
  const [view] = useViewParams();
  const label = viewContextLabel(dataset, toViewContext(dataset, view));
  return <p className={CHIP}>{`Answering about: ${label}`}</p>;
}

/** Holds the chip's place until the URL is read. */
export function ContextChipPlaceholder() {
  return <p className={`${CHIP} invisible`}>Answering about</p>;
}
