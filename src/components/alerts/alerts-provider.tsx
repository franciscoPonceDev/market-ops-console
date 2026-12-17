"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

// By default a request made offline waits in silence. This way it fails, and the reader is told.
const defaultOptions = {
  queries: { networkMode: "always" },
  mutations: { networkMode: "always" },
} as const;

/** The query cache for the alert rules and, while live mode is on, the live figures: the only server state that changes. */
export function AlertsProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
