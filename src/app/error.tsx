"use client";

import { Button } from "@/components/ui/button";
import { PageMessage } from "@/components/ui/page-message";
import { useReportPageError } from "@/lib/use-report-page-error";

/** What a visitor sees when a page fails. The error itself is never shown: it may hold details meant for developers. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useReportPageError("Page failed", error);
  return (
    <PageMessage
      title="Something went wrong"
      message="The page couldn’t be shown. Trying again often fixes it."
    >
      <Button variant="primary" onClick={() => retry()}>
        Try again
      </Button>
    </PageMessage>
  );
}
