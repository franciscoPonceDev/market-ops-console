"use client";

import { Badge } from "@/components/ui/badge";
import { toViewContext, viewContextLabel } from "@/lib/chat/view-context";
import type { Dataset } from "@/lib/schemas/dataset";
import { useViewParams } from "@/lib/use-view-params";

/** What the next question will be about. */
export function ContextChip({ dataset }: { dataset: Dataset }) {
  const [view] = useViewParams();
  const label = viewContextLabel(dataset, toViewContext(dataset, view));
  return <Badge>{`Answering about: ${label}`}</Badge>;
}

/** Holds the chip's place until the URL is read. */
export function ContextChipPlaceholder() {
  return <Badge className="invisible">Answering about</Badge>;
}
