"use client";

import type { ComponentProps, MouseEvent } from "react";
import { goToView } from "@/lib/go-to-view";
import { useAtClick } from "@/lib/latest-params";

type InPlaceLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  /** Builds the destination when clicked, for links that depend on the current URL. Defaults to `href`, with any choice made since it was drawn. */
  hrefAt?: () => string;
  /** The link is to one month, as in a table of months, so a month chosen since doesn't replace it. */
  ownPeriod?: boolean;
};

/** Updates the URL in place and lets the page follow it. Modified clicks stay the browser's. */
export function InPlaceLink({
  href,
  hrefAt,
  ownPeriod,
  onClick,
  children,
  ...props
}: InPlaceLinkProps) {
  const atClick = useAtClick();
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
    goToView(hrefAt ? hrefAt() : atClick.href(href, ownPeriod));
  };
  return (
    <a {...props} href={href} onClick={handleClick}>
      {children}
    </a>
  );
}
