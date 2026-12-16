"use client";

import { ModeToggle } from "@/components/shell/mode-toggle";
import { PeriodPicker } from "@/components/shell/period-picker";
import { useViewParams } from "@/lib/use-view-params";

/** Mode and period, driven by the URL. Takes no dataset, only what the picker lists. */
export function HeaderControls({
  periods,
  latestPeriod,
}: {
  periods: string[];
  latestPeriod: string;
}) {
  const [{ mode, period }, setParams] = useViewParams();
  return (
    <>
      <ModeToggle value={mode} onChange={(next) => setParams({ mode: next })} />
      <PeriodPicker
        periods={periods}
        value={period && periods.includes(period) ? period : latestPeriod}
        onChange={(next) => setParams({ period: next })}
      />
    </>
  );
}
