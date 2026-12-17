"use client";

import {
  createLoader,
  parseAsString,
  useQueryState,
  useQueryStates,
} from "nuqs";
import { searchParams } from "@/lib/search-params";

/** The URL params that drive the view; the one place components read or write them. */
export function useViewParams() {
  return useQueryStates(searchParams);
}

/** The params in a query string. */
export const loadViewParams = createLoader(searchParams);

/** The same params read once, for event handlers that shouldn't re-render when the URL changes. */
export function readViewParams() {
  return loadViewParams(window.location.search);
}

/** The mode, kpi and heat exactly as the URL has them, so an unknown one can be named. `useViewParams` already replaced it with the default. */
export function useRawDisplayParams(): {
  mode: string | null;
  kpi: string | null;
  heat: string | null;
} {
  const [mode] = useQueryState("mode", parseAsString);
  const [kpi] = useQueryState("kpi", parseAsString);
  const [heat] = useQueryState("heat", parseAsString);
  return { mode, kpi, heat };
}
