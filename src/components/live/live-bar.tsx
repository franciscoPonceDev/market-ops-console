import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatPeriod } from "@/lib/format";
import type { LiveState } from "./use-live";

/** Returns its parts unwrapped, so the parent lays them out: the buttons as items in a wrapping flex row, the sentence and the status line each on a full line below them. */
export function LiveBar({
  state,
  hasFigures = true,
  latestPeriod,
  message,
  onGoLive,
  onPause,
  onTurnOff,
}: {
  state: LiveState;
  /** False until the first update arrives: the page still shows the published figures. */
  hasFigures?: boolean;
  latestPeriod: string;
  message: string;
  onGoLive: () => void;
  onPause: () => void;
  onTurnOff: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const month = formatPeriod(latestPeriod);
  return (
    <>
      <Button ref={first} onClick={state === "live" ? onPause : onGoLive}>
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
        <p className="w-full text-body text-muted">
          Live, simulated. {month} figures update every 5 seconds. Status, share
          and notes stay as published.
        </p>
      ) : null}
      {state === "paused" ? (
        <p className="w-full text-body text-muted">
          {hasFigures
            ? `Paused. Live, simulated figures for ${month}. Status, share and notes stay as published.`
            : "Paused before any live figures arrived. All figures are as published."}
        </p>
      ) : null}
      {state !== "off" ? (
        <p
          role="status"
          data-testid="live-status"
          // Holds its line while empty, so the first message doesn’t push the page down.
          className="min-h-5 w-full text-body text-ink"
        >
          {message}
        </p>
      ) : null}
    </>
  );
}
