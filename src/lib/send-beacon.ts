/** Sends JSON in the background, even while the page is closing. Where that isn't possible, or it fails, nothing happens: reporting must never break the page. */
export function sendBeacon(path: string, body: unknown): void {
  try {
    if (typeof navigator === "undefined" || !navigator.sendBeacon) return;
    // A Blob, because that is how the type is set to JSON.
    navigator.sendBeacon(
      path,
      new Blob([JSON.stringify(body)], { type: "application/json" }),
    );
  } catch {
    // Nothing to do: there is nowhere left to report it.
  }
}
