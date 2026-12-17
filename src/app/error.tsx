"use client";

import { Button } from "@/components/ui/button";

/** What a visitor sees when a page fails. The error itself is never shown: it may hold details meant for developers. */
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-view font-semibold text-ink">Something went wrong</h1>
      <p className="text-body text-ink">
        The page couldn’t be shown. Trying again often fixes it.
      </p>
      <Button variant="primary" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
