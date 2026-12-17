"use client";

import type { ComponentProps, MouseEvent } from "react";

/**
 * Goes to a part of this page by id. The browser would add a history entry that
 * Next's router doesn't know, and Back to it would change the URL but not the page.
 */
export function InPageLink({
  to,
  onFollow,
  ...props
}: Omit<ComponentProps<"a">, "href" | "onClick"> & {
  to: string;
  /** Runs first, for a target that is hidden until then. */
  onFollow?: () => void;
}) {
  const follow = (event: MouseEvent) => {
    // Ctrl, Cmd, Shift and Alt clicks stay the browser's: new tab, new window, download.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    onFollow?.();
    const target = document.getElementById(to);
    target?.scrollIntoView();
    target?.focus({ preventScroll: true });
  };
  return (
    // eslint-disable-next-line jsx-a11y/anchor-has-content -- the content arrives in props
    <a {...props} href={`#${to}`} onClick={follow} />
  );
}
