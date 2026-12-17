import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, useState } from "react";
import { anySignal } from "@/lib/any-signal";
import { overlayLive } from "@/lib/live/overlay";
import type { Dataset } from "@/lib/schemas/dataset";
import { liveUpdateSchema, type LiveUpdate } from "@/lib/schemas/live";

export const LIVE_INTERVAL_MS = 5000;
/** An answer slower than this counts as failed. Without it a stuck request would block every later poll. */
const LIVE_TIMEOUT_MS = LIVE_INTERVAL_MS * 2;
const LIVE_KEY = ["live"];

export type LiveState = "off" | "live" | "paused";

export type Live = ReturnType<typeof useLive>;

const LatestLive = createContext<Live | null>(null);

/** Gives live mode as it is now to the live bar, inside a dashboard that redraws a moment later. */
export const LatestLiveProvider = LatestLive.Provider;

export function useLatestLive(): Live {
  const live = useContext(LatestLive);
  if (!live) throw new Error("useLatestLive needs a LatestLiveProvider.");
  return live;
}

export function useLive(published: Dataset) {
  const client = useQueryClient();
  const [state, setState] = useState<LiveState>("off");
  const query = useQuery({
    queryKey: LIVE_KEY,
    queryFn: async ({ client, signal }) => {
      const last = client.getQueryData<LiveUpdate>(LIVE_KEY)?.tick ?? 0;
      const res = await fetch(`/api/live?tick=${last + 1}`, {
        signal: anySignal([signal, AbortSignal.timeout(LIVE_TIMEOUT_MS)]),
      });
      if (!res.ok) throw new Error(`Live figures: ${res.status}`);
      return liveUpdateSchema(published).parse(await res.json());
    },
    enabled: state === "live",
    refetchInterval: LIVE_INTERVAL_MS,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const update = query.data;
  const dataset = useMemo(
    () =>
      state === "off" || !update ? published : overlayLive(published, update),
    [state, update, published],
  );
  return {
    state,
    dataset,
    tick: update?.tick ?? 0,
    hasFigures: update !== undefined,
    // Still failing until a response gets through; a retry doesn't clear it.
    failing: state === "live" && query.errorUpdatedAt > query.dataUpdatedAt,
    goLive: () => setState("live"),
    // Removing the query too means the next Go live starts clean, with no old figures or error.
    turnOff: () => {
      setState("off");
      void client.cancelQueries({ queryKey: LIVE_KEY });
      client.removeQueries({ queryKey: LIVE_KEY });
    },
    pause: () => {
      setState("paused");
      void client.cancelQueries({ queryKey: LIVE_KEY });
    },
  };
}
