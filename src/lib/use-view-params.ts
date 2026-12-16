"use client";

import { parseAsString, useQueryState, useQueryStates } from "nuqs";
import { searchParams } from "@/lib/search-params";

/** The URL params that drive the view; the one place components read or write them. */
export function useViewParams() {
  return useQueryStates(searchParams);
}

/** The mode and kpi exactly as the URL has them, so an unknown one can be named. `useViewParams` already replaced it with the default. */
export function useRawDisplayParams(): {
  mode: string | null;
  kpi: string | null;
} {
  const [mode] = useQueryState("mode", parseAsString);
  const [kpi] = useQueryState("kpi", parseAsString);
  return { mode, kpi };
}
