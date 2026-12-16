"use client";

import { useQueryStates } from "nuqs";
import { searchParams } from "@/lib/search-params";

/** The URL params that drive the view; the one place components read or write them. */
export function useViewParams() {
  return useQueryStates(searchParams);
}
