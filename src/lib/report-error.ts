import { sendBeacon } from "./send-beacon";

// What the server accepts, so a long message or stack can't make a report get refused.
export const MAX_MESSAGE = 500;
export const MAX_STACK = 4_000;
export const MAX_WHAT = 100;

// Beaconed already in this page load, so a failing poll doesn't report itself every few seconds.
const reported = new Set<string>();

/** An Error, or a DOMException, which another window or jsdom makes without being an Error. */
function isErrorLike(value: unknown): value is Error {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "message" in value &&
    typeof value.message === "string"
  );
}

const cut = (text: string, max: number) => text.slice(0, max);

/** Says what failed, wherever it is caught. The console gets every one; the server gets each distinct error once per page load. */
export function reportError(
  what: string,
  error: unknown,
  { digest }: { digest?: string } = {},
): void {
  const isError = isErrorLike(error);
  // Pressing Stop, or a cancelled request, is not a failure. A timeout is.
  if (isError && error.name === "AbortError") return;
  console.error(what, error);
  const report = {
    what: cut(what, MAX_WHAT),
    name: isError ? error.name : "NonError",
    message: cut(isError ? error.message : String(error), MAX_MESSAGE),
    stack: cut((isError && error.stack) || "", MAX_STACK),
    digest,
    path: window.location.pathname,
  };
  // The stack is left out: the same failure reached from another call site is still the same failure.
  const key = JSON.stringify([report.what, report.name, report.message]);
  if (reported.has(key)) return;
  reported.add(key);
  sendBeacon("/api/errors", report);
}
