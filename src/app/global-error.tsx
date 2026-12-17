"use client";

import { Button } from "@/components/ui/button";
import { atkinson } from "./fonts";
import "./globals.css";

/** Replaces the whole document when even the layout fails, so it brings its own html, body, fonts and styles. The error itself is never shown. */
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" className={`${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 p-6">
          <h1 className="text-view font-semibold text-ink">
            Something went wrong
          </h1>
          <p className="text-body text-ink">
            The console couldn’t be shown. Trying again often fixes it.
          </p>
          <Button variant="primary" onClick={() => retry()}>
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
