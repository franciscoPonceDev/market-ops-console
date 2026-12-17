import { useEffect } from "react";
import { digestOf } from "./digest-of";
import { reportError } from "./report-error";

/** For the pages Next shows when a route or the whole document fails. */
export function useReportPageError(what: string, error: unknown) {
  useEffect(() => {
    reportError(what, error, { digest: digestOf(error) });
  }, [what, error]);
}
