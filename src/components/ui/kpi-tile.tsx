import { useState } from "react";
import { StatusPill } from "./status-pill";

export function KpiTile({
  label,
  value,
  change,
  status,
  tintKey,
}: {
  label: string;
  value: string;
  change?: string;
  status?: string;
  /** Tints the tile when this changes along with the shown value. Leave it out, or let it go, for no tint. */
  tintKey?: number;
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
    <div className="relative isolate rounded-card border border-line bg-surface p-4">
      {seen.tints > 0 ? (
        // A new key restarts the fade.
        <span
          key={seen.tints}
          data-tint
          aria-hidden="true"
          className="live-tint absolute inset-0 -z-10 rounded-card"
        />
      ) : null}
      <p className="text-small text-muted">{label}</p>
      <p className="text-kpi font-semibold text-ink">{value}</p>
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
