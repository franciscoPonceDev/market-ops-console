"use client";

import { parseAsString, useQueryState, useQueryStates } from "nuqs";
import { searchParams } from "@/lib/search-params";

/** The URL params that drive the view; the one place components read or write them. */
export function useViewParams() {
  return useQueryStates(searchParams);
}

/** The mode exactly as the URL has it, so an unknown one can be named. `useViewParams` already replaced it with the default. */
export function useRawMode(): string | null {
  const [mode] = useQueryState("mode", parseAsString);
  return mode;
}
