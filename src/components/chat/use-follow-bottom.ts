import {
  useCallback,
  useEffect,
  useRef,
  type RefObject,
  type UIEvent,
} from "react";

// How close to the bottom, when scrolling down, counts as back at the latest text.
const NEAR_BOTTOM = 48;

/**
 * Keeps a scrolling region at its latest content until the reader scrolls up,
 * and again once they return to the bottom or `follow` is called.
 */
export function useFollowBottom(
  region: RefObject<HTMLElement | null>,
  content: readonly unknown[],
) {
  const following = useRef(true);
  const lastTop = useRef(0);
  const hasContent = content.length > 0;

  const toBottom = useCallback((el: HTMLElement) => {
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
  }, []);

  useEffect(() => {
    const el = region.current;
    // A hidden region has no height and reports a scroll position of 0.
    if (!el || !hasContent || el.clientHeight === 0) return;
    // The reader has just scrolled up, and the scroll event is still to come.
    if (el.scrollTop < lastTop.current - 1) following.current = false;
    if (following.current) toBottom(el);
  }, [region, content, hasContent, toBottom]);

  // Being shown again or resized moves the bottom without new content.
  useEffect(() => {
    const el = region.current;
    if (!el || !hasContent) return;
    const observer = new ResizeObserver(() => {
      if (following.current && el.clientHeight > 0) toBottom(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [region, hasContent, toBottom]);

  const onScroll = ({ currentTarget: el }: UIEvent<HTMLElement>) => {
    if (el.clientHeight === 0) return;
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (gap <= 1) following.current = true;
    else if (el.scrollTop < lastTop.current) following.current = false;
    else if (el.scrollTop > lastTop.current && gap <= NEAR_BOTTOM)
      following.current = true;
    lastTop.current = el.scrollTop;
  };

  /** Follows the next content, wherever the reader had scrolled. */
  const follow = useCallback(() => {
    following.current = true;
    lastTop.current = 0;
  }, []);

  return { onScroll, follow };
}
