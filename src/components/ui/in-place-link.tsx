"use client";

import type { ComponentProps, MouseEvent } from "react";
import { focusLost, VIEW_HEADING_ID } from "@/lib/view-heading";

type InPlaceLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  /** Builds the destination when clicked, for links that depend on the current URL. Defaults to `href`. */
  hrefAt?: () => string;
};

function sameView(a: URL, b: URL): boolean {
  const params = (url: URL) =>
    new URLSearchParams([...url.searchParams].sort()).toString();
  return a.pathname === b.pathname && params(a) === params(b);
}

/** Updates the URL in place and lets the page follow it. Modified clicks stay the browser's. */
export function InPlaceLink({
  href,
  hrefAt,
  onClick,
  children,
  ...props
}: InPlaceLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const next = hrefAt ? hrefAt() : href;
    const current = new URL(window.location.href);
    const changes = !sameView(current, new URL(next, current));
    if (changes) window.history.pushState(null, "", next);
    // Only a click scrolls; Back, Forward and the period picker leave the page where it is.
    const heading = document.getElementById(VIEW_HEADING_ID);
    heading?.scrollIntoView({ block: "nearest" });
    // The dashboard looks after focus when the URL changes. When it doesn't, the scroll alone may have left the link off-screen.
    if (!changes && focusLost()) heading?.focus({ preventScroll: true });
  };
  return (
    <a {...props} href={href} onClick={handleClick}>
      {children}
    </a>
  );
}
