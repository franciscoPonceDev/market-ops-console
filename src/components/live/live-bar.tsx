import { Button } from "@/components/ui/button";
import { formatPeriod } from "@/lib/format";
import type { LiveState } from "./use-live";

export function LiveBar({
  state,
  latestPeriod,
  onStart,
}: {
  state: LiveState;
  latestPeriod: string;
  onStart: () => void;
}) {
  const month = formatPeriod(latestPeriod);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={onStart}>Go live</Button>
      {state === "live" ? (
        <p className="text-body text-muted">
          Live, simulated. {month} figures update every 5 seconds. Status, share
          and notes stay as published.
        </p>
      ) : null}
    </div>
  );
}
