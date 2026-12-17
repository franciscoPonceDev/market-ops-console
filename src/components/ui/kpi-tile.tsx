import { useState } from "react";
import { cn } from "@/lib/cn";
import { StatusPill } from "./status-pill";

export function KpiTile({
  label,
  value,
  change,
  status,
  tintKey,
  className,
}: {
  label: string;
  value: string;
  change?: string;
  status?: string;
  /** Tints the tile when this changes along with the shown value. Leave it out, or let it go, for no tint. */
  tintKey?: number;
  /** Where the tile sits in a strip, e.g. spanning columns. */
  className?: string;
}) {
  const [seen, setSeen] = useState({ value, tintKey, tints: 0 });
  if (seen.value !== value || seen.tintKey !== tintKey) {
    const tint =
      seen.value !== value &&
      tintKey !== undefined &&
      seen.tintKey !== undefined &&
      tintKey !== seen.tintKey;
    setSeen({ value, tintKey, tints: seen.tints + (tint ? 1 : 0) });
  }
  return (
    <div
      className={cn(
        "relative isolate min-w-0 bg-surface p-3 @min-[30rem]:p-4",
        className,
      )}
    >
      {seen.tints > 0 ? (
        // A new key restarts the fade.
        <span
          key={seen.tints}
          data-tint
          aria-hidden="true"
          className="live-tint absolute inset-0 -z-10"
        />
      ) : null}
      <p className="text-small text-muted">{label}</p>
      <p className="text-kpi-compact font-medium tracking-tight text-ink @min-[30rem]:text-kpi">
        {value}
      </p>
      {change !== undefined || status !== undefined ? (
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {change !== undefined ? (
            <span className="text-small text-ink">{change}</span>
          ) : null}
          {status !== undefined ? <StatusPill status={status} /> : null}
        </p>
      ) : null}
    </div>
  );
}
