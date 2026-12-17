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
 * Keeps a scrolling region at the end of its content until the reader scrolls up,
 * and again once they return to the bottom or `follow` is called.
 */
export function useFollowBottom(
  region: RefObject<HTMLElement | null>,
  content: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const following = useRef(true);
  const lastTop = useRef(0);

  const toBottom = useCallback((el: HTMLElement) => {
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
  }, []);

  // Covers new text, a resized panel and a panel shown again. In each frame the
  // browser sends scroll events first, so onScroll has already seen the reader move.
  useEffect(() => {
    const el = region.current;
    const inner = content.current;
    if (!enabled || !el || !inner) return;
    const observer = new ResizeObserver(() => {
      if (following.current && !isHidden(el)) toBottom(el);
    });
    observer.observe(el);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [region, content, enabled, toBottom]);

  const onScroll = ({ currentTarget: el }: UIEvent<HTMLElement>) => {
    if (isHidden(el)) return;
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (gap <= 1) following.current = true;
    else if (el.scrollTop < lastTop.current) following.current = false;
    else if (el.scrollTop > lastTop.current && gap <= NEAR_BOTTOM)
      following.current = true;
    lastTop.current = el.scrollTop;
  };

  /** Goes to the bottom and stays there, wherever the reader had scrolled. */
  const follow = () => {
    following.current = true;
    // Now, because new content of the same size wouldn't trigger the observer.
    if (region.current) toBottom(region.current);
  };

  return { onScroll, follow };
}

/** A hidden region has no height and loses its scroll position. */
const isHidden = (el: HTMLElement) => el.clientHeight === 0;
