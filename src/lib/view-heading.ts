/** The dashboard's view heading, which links scroll to and focus moves to. */
export const VIEW_HEADING_ID = "view-heading";

/** Focus is lost when its element left the page, or sits entirely off-screen. */
export function focusLost(): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return true;
  const { top, bottom, left, right } = active.getBoundingClientRect();
  return (
    bottom < 0 ||
    top > window.innerHeight ||
    right < 0 ||
    left > window.innerWidth
  );
}

export const APP_NAME = "Market Operations Console";

/** The tab's title: the view's heading, then the app. The portfolio is the app's own name. */
export function documentTitle(heading: string, portfolio: boolean): string {
  return portfolio ? APP_NAME : `${heading} · ${APP_NAME}`;
}
