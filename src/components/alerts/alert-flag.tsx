import { Bell, Siren } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AlertRule } from "@/lib/schemas/alerts";

export type Severity = AlertRule["severity"];

// Different shapes from the status icons, and from each other, so colour carries nothing alone.
const PRESENTATION = {
  critical: {
    label: "Critical alert",
    Icon: Siren,
    colour: "text-off-track-mark",
  },
  warning: { label: "Warning alert", Icon: Bell, colour: "text-at-risk-mark" },
} as const;

export const severityLabel = (severity: Severity) =>
  PRESENTATION[severity].label;

/** Marks a market that breaches an alert rule. */
export function AlertFlag({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  const { label, Icon, colour } = PRESENTATION[severity];
  return (
    <span className={cn("inline-flex align-middle", colour, className)}>
      {/* Named by a title, not hidden text, which would widen or spill out of a table column. */}
      <Icon role="img" className="size-4 shrink-0">
        <title>{label}</title>
      </Icon>
    </span>
  );
}
