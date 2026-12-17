"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { useViewParams } from "./use-view-params";

type ViewParams = ReturnType<typeof useViewParams>[0];

const LatestParams = createContext<ViewParams | null>(null);

/** Gives the URL params as they are now to controls inside the dashboard, which itself redraws from them a moment later. */
export const LatestParamsProvider = LatestParams.Provider;

/** Null outside the dashboard. Reading it redraws the component on every URL change, so read it in a small one. */
export const useLatestParams = () => useContext(LatestParams);

/** Hands a control the param's value as it is now, so a choice shows at once. Outside the dashboard it is `value`. */
export function Latest<K extends keyof ViewParams>({
  param,
  value,
  children,
}: {
  param: K;
  value: ViewParams[K];
  children: (value: ViewParams[K]) => ReactNode;
}) {
  const latest = useLatestParams();
  return children(latest ? latest[param] : value);
}

/** For click handlers, which can run while the dashboard still shows the choice before the last one. Neither function ever changes, so reading this redraws nothing. */
type AtClick = {
  /** Where a link drawn earlier goes now: the same place, with the choices the URL holds. `ownPeriod` keeps the link's own month. */
  href: (drawn: string, ownPeriod?: boolean) => string;
  /** The month chosen now, given the one that is drawn. */
  period: (drawn: string) => string;
};

const AtClickContext = createContext<AtClick>({
  href: (drawn) => drawn,
  period: (drawn) => drawn,
});

export const AtClickProvider = AtClickContext.Provider;

/** Outside the dashboard, what is drawn is what counts. */
export const useAtClick = () => useContext(AtClickContext);
