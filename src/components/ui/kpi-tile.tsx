import { StatusPill } from "./status-pill";

export function KpiTile({
  label,
  value,
  change,
  status,
}: {
  label: string;
  value: string;
  change?: string;
  status?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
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
