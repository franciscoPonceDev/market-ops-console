import {
  CircleCheck,
  CircleHelp,
  OctagonX,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { isStatus, type Status } from "@/lib/status";

export type Presentation = {
  label: string;
  Icon: LucideIcon;
  className: string;
};

const PRESENTATION: Record<Status | "unknown", Presentation> = {
  on_track: {
    label: "On track",
    Icon: CircleCheck,
    className: "text-on-track-text [&>svg]:text-on-track-mark",
  },
  at_risk: {
    label: "At risk",
    Icon: TriangleAlert,
    className: "rounded-pill bg-at-risk-tint px-2 text-at-risk-text",
  },
  off_track: {
    label: "Off track",
    Icon: OctagonX,
    className: "rounded-pill bg-off-track-tint px-2 text-off-track-text",
  },
  unknown: { label: "Unknown", Icon: CircleHelp, className: "text-muted" },
};

/** The label, icon and colours of a status, shared with the map. Anything unrecognised is "Unknown". */
export function presentationFor(status: string): Presentation {
  return PRESENTATION[isStatus(status) ? status : "unknown"];
}

export function StatusPill({ status }: { status: string }) {
  const { label, Icon, className } = presentationFor(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 align-middle text-small font-medium",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {label}
    </span>
  );
}
