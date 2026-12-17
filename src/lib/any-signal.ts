/** Aborts when any of `signals` does, with the same reason. AbortSignal.any is missing in older browsers. */
export function anySignal(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === "function") return AbortSignal.any(signals);
  const controller = new AbortController();
  const done: Array<() => void> = [];
  const abort = (reason: unknown) => {
    for (const stop of done) stop();
    controller.abort(reason);
  };
  for (const signal of signals) {
    if (signal.aborted) {
      abort(signal.reason);
      break;
    }
    const onAbort = () => abort(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    done.push(() => signal.removeEventListener("abort", onAbort));
  }
  return controller.signal;
}
