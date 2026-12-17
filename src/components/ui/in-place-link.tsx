"use client";

import type { ComponentProps, MouseEvent } from "react";
import { goToView } from "@/lib/go-to-view";

type InPlaceLinkProps = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  /** Builds the destination when clicked, for links that depend on the current URL. Defaults to `href`. */
  hrefAt?: () => string;
};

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
    goToView(hrefAt ? hrefAt() : href);
  };
  return (
    <a {...props} href={href} onClick={handleClick}>
      {children}
    </a>
  );
}
