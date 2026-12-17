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
    // A removed element may send no blur, or one after it left the page. Focus that left normally is forgotten.
    const forget = (event: FocusEvent) => {
      if (event.target instanceof Node && event.target.isConnected)
        last.current = null;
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
