"use client";

import { Button } from "@/components/ui/button";
import { PageMessage } from "@/components/ui/page-message";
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
        <PageMessage
          title="Something went wrong"
          message="The console couldn’t be shown. Trying again often fixes it."
        >
          <Button variant="primary" onClick={() => retry()}>
            Try again
          </Button>
        </PageMessage>
      </body>
    </html>
  );
}
