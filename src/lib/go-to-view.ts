import { focusLost, VIEW_HEADING_ID } from "@/lib/view-heading";

function sameView(a: URL, b: URL): boolean {
  const params = (url: URL) =>
    new URLSearchParams([...url.searchParams].sort()).toString();
  return a.pathname === b.pathname && params(a) === params(b);
}

/** Moves to the view at `href` without leaving the page, and lets the page follow it. */
export function goToView(href: string) {
  const current = new URL(window.location.href);
  const changes = !sameView(current, new URL(href, current));
  if (changes) window.history.pushState(null, "", href);
  // Only a chosen link scrolls; Back, Forward and the period picker leave the page where it is.
  const heading = document.getElementById(VIEW_HEADING_ID);
  heading?.scrollIntoView({ block: "nearest" });
  // The dashboard looks after focus when the URL changes. When it doesn't, the scroll alone may have left focus off-screen.
  if (!changes && focusLost()) heading?.focus({ preventScroll: true });
}
