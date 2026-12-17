import { useEffect, useRef, type RefObject } from "react";

/**
 * Live figures re-rank lists, so a focused link can be removed and focus falls to the page. After `changed` changes, send it to the view heading, without scrolling.
 * Only when the element last focused inside `root` is gone and nothing else has focus: a mouse user, or someone in the chat, is left alone.
 */
export function useKeepFocus(
  root: RefObject<HTMLElement | null>,
  heading: RefObject<HTMLElement | null>,
  changed: unknown,
) {
  const last = useRef<EventTarget | null>(null);

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const remember = (event: FocusEvent) => {
      last.current = event.target;
    };
    // Chromium sends focusout just before it removes an element, so look again once the removal is done. Focus that left normally is forgotten; a link keeps it while the window is in the background.
    const forget = ({ target }: FocusEvent) => {
      queueMicrotask(() => {
        if (
          last.current === target &&
          target instanceof Node &&
          target.isConnected &&
          document.activeElement !== target
        )
          last.current = null;
      });
    };
    box.addEventListener("focusin", remember);
    box.addEventListener("focusout", forget);
    return () => {
      box.removeEventListener("focusin", remember);
      box.removeEventListener("focusout", forget);
    };
  }, [root]);

  useEffect(() => {
    const element = last.current;
    if (!(element instanceof Node) || element.isConnected) return;
    last.current = null;
    if (document.activeElement === document.body)
      heading.current?.focus({ preventScroll: true });
  }, [changed, heading]);
}
