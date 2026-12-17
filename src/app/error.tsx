"use client";

import { Button } from "@/components/ui/button";
import { PageMessage } from "@/components/ui/page-message";

/** What a visitor sees when a page fails. The error itself is never shown: it may hold details meant for developers. */
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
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
