"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A button that opens a chart's table alternative. The table gets the id and is shown in a bordered box. */
export function TableDisclosure({
  label = "View as table",
  children,
}: {
  label?: string;
  children: (tableId: string) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const tableId = useId();
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="ghost"
        // Its text lines up with the content below, not its own padding.
        className="-ml-3"
        aria-expanded={open}
        aria-controls={open ? tableId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        {open ? (
          <ChevronUp aria-hidden="true" className="size-4" />
        ) : (
          <ChevronDown aria-hidden="true" className="size-4" />
        )}
      </Button>
      {open ? (
        <div className="w-full rounded-control border border-line">
          {children(tableId)}
        </div>
      ) : null}
    </div>
  );
}
