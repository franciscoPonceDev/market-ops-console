import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatPeriod } from "@/lib/format";
import type { LiveState } from "./use-live";

export function LiveBar({
  state,
  latestPeriod,
  message,
  onStart,
  onPause,
  onResume,
  onTurnOff,
}: {
  state: LiveState;
  latestPeriod: string;
  message: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onTurnOff: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const month = formatPeriod(latestPeriod);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        ref={first}
        onClick={{ off: onStart, live: onPause, paused: onResume }[state]}
      >
        {state === "off" ? "Go live" : state === "live" ? "Pause" : "Resume"}
      </Button>
      {state !== "off" ? (
        <Button
          variant="ghost"
          onClick={() => {
            // The first button is where Go live comes back, so focus goes there.
            first.current?.focus();
            onTurnOff();
          }}
        >
          Turn off live
        </Button>
      ) : null}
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
      {state !== "off" ? (
        <p
          role="status"
          data-testid="live-status"
          className="w-full text-body text-ink"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
