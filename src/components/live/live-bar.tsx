import { Button } from "@/components/ui/button";
import { formatPeriod } from "@/lib/format";
import type { LiveState } from "./use-live";

export function LiveBar({
  state,
  latestPeriod,
  onStart,
  onPause,
  onResume,
}: {
  state: LiveState;
  latestPeriod: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
}) {
  const month = formatPeriod(latestPeriod);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        onClick={{ off: onStart, live: onPause, paused: onResume }[state]}
      >
        {state === "off" ? "Go live" : state === "live" ? "Pause" : "Resume"}
      </Button>
      {state === "live" ? (
        <p className="text-body text-muted">
          Live, simulated. {month} figures update every 5 seconds. Status, share
          and notes stay as published.
        </p>
      ) : null}
      {state === "paused" ? (
        <p className="text-body text-muted">
          Paused. Live, simulated figures for {month}. Status, share and notes
          stay as published.
        </p>
      ) : null}
    </div>
  );
}
