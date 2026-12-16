"use client";

import type { ComponentProps, MouseEvent } from "react";
import { VIEW_HEADING_ID } from "@/lib/view-heading";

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
    if (!sameView(current, new URL(next, current)))
      window.history.pushState(null, "", next);
    // Only a click scrolls; Back, Forward and the period picker leave the page where it is.
    document
      .getElementById(VIEW_HEADING_ID)
      ?.scrollIntoView({ block: "nearest" });
  };
  return (
    <a {...props} href={href} onClick={handleClick}>
      {children}
    </a>
  );
}
