"use client";

import {
  isCancelledError,
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { reportError } from "@/lib/report-error";

// By default a request made offline waits in silence. This way it fails, and the reader is told.
const defaultOptions = {
  queries: { networkMode: "always" },
  mutations: { networkMode: "always" },
} as const;

/** Names what failed by its key's first part, which is a fixed word, never something typed by the reader. */
const label = (key: readonly unknown[] | undefined) =>
  key?.[0] === undefined ? "" : `: ${String(key[0])}`;

function createClient() {
  // One place for every failed load, poll and save. A cancelled request isn't a failure.
  return new QueryClient({
    defaultOptions,
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (!isCancelledError(error))
          reportError(`Query failed${label(query.queryKey)}`, error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (!isCancelledError(error))
          reportError(
            `Mutation failed${label(mutation.options.mutationKey)}`,
            error,
          );
      },
    }),
  });
}

/** The query cache for the alert rules and, while live mode is on, the live figures: the only server state that changes. */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
