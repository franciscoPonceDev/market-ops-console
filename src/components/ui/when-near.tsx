"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Holds its children back until they are within `margin` pixels of the screen, so code further down the page isn't downloaded on arrival. Then they stay.
 * A key press shows them too, or Tab would skip what is inside, and so does printing. The placeholder has to take the same space.
 */
export function WhenNear({
  margin = 600,
  placeholder,
  children,
}: {
  margin?: number;
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (near || !box) return;
    const show = () => setNear(true);
    if (typeof IntersectionObserver === "undefined") {
      show();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) show();
      },
      { rootMargin: `${margin}px 0px` },
    );
    observer.observe(box);
    window.addEventListener("keydown", show);
    window.addEventListener("beforeprint", show);
    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", show);
      window.removeEventListener("beforeprint", show);
    };
  }, [near, margin]);

  return near ? (
    children
  ) : (
    <div ref={ref} className="h-full">
      {placeholder}
    </div>
  );
}
