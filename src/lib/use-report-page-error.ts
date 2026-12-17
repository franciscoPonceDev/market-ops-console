import { useEffect } from "react";
import { reportError } from "./report-error";

/** The digest is what Next's server logs show for the same failure. Only an Error from the server has one. */
function digestOf(error: unknown): string | undefined {
  return typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
    ? error.digest
    : undefined;
}

/** For the pages Next shows when a route or the whole document fails. */
export function useReportPageError(what: string, error: unknown) {
  useEffect(() => {
    reportError(what, error, { digest: digestOf(error) });
  }, [what, error]);
}
