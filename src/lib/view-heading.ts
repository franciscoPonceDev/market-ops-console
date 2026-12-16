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
