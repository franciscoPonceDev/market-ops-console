import {
  MAX_MESSAGE,
  MAX_PATH,
  MAX_STACK,
  MAX_WHAT,
  type ErrorReport,
} from "@/lib/schemas/telemetry";
import { digestOf } from "./digest-of";
import { sendBeacon } from "./send-beacon";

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

// What an error report needs. Sentry's other parts would also send what was clicked, whose label can hold a chat question, and the full URL, or send uncaught errors a second time.
const SENTRY_PARTS = new Set(["Dedupe", "LinkedErrors"]);

// Only loaded when there is a DSN, so visitors otherwise download nothing extra.
let sentry: Promise<typeof import("@sentry/browser")> | undefined;

function sendToSentry(what: string, error: unknown) {
  // Written out in full, so the build can put the value in.
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  sentry ??= import("@sentry/browser").then((Sentry) => {
    Sentry.init({
      dsn,
      integrations: (defaults) =>
        defaults.filter(({ name }) => SENTRY_PARTS.has(name)),
      dataCollection: { userInfo: false },
    });
    return Sentry;
  });
  sentry
    .then((Sentry) => Sentry.captureException(error, { tags: { what } }))
    // Reporting must never break the page, and a failed download isn't worth another report. The next error tries again: being offline often causes both.
    .catch(() => {
      sentry = undefined;
    });
}

/** String() throws on an object that has no way to become text. */
function asText(value: unknown) {
  try {
    return String(value);
  } catch {
    return "No description";
  }
}

const cut = (text: string, max: number) => text.slice(0, max);

/** Says what failed, wherever it is caught. The console gets every one; the server gets each distinct error once per page load. */
export function reportError(
  what: string,
  error: unknown,
  { digest = digestOf(error) }: { digest?: string } = {},
): void {
  const isError = isErrorLike(error);
  // Pressing Stop, or a cancelled request, is not a failure. A timeout is.
  if (isError && error.name === "AbortError") return;
  console.error(what, error);
  const report: ErrorReport = {
    what: cut(what, MAX_WHAT),
    name: cut(isError ? error.name : "NonError", MAX_WHAT),
    message: cut(isError ? error.message : asText(error), MAX_MESSAGE),
    stack: cut(
      isError && typeof error.stack === "string" ? error.stack : "",
      MAX_STACK,
    ),
    digest: digest === undefined ? undefined : cut(digest, MAX_WHAT),
    path: cut(window.location.pathname, MAX_PATH),
  };
  // The stack is left out: the same failure reached from another call site is still the same failure. The digest is in: production gives every server failure the same message.
  const key = JSON.stringify([
    report.what,
    report.name,
    report.message,
    report.digest,
  ]);
  if (reported.has(key)) return;
  reported.add(key);
  sendBeacon("/api/errors", report);
  sendToSentry(report.what, error);
}
