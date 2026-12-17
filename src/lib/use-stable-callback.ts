import { useCallback, useLayoutEffect, useRef } from "react";

/** A function that never changes but always runs the latest `fn`, for handlers passed to a memoised component. Not for calling while rendering. */
export function useStableCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
