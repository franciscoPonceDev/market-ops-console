import {
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  PANEL_MAX,
  PANEL_MIN,
  clampPanelWidth,
  widthAfterClick,
  widthAfterKey,
} from "./panel-width";

/** How far the pointer must move, in CSS pixels, before a press is a drag. */
const DRAG_THRESHOLD = 4;

export type ChatPanelProps = {
  width: number;
  collapsed: boolean;
  onWidthChange: (width: number) => void;
  onCollapsedChange: (collapsed: boolean) => void;
  children: ReactNode;
};

export function ChatPanel({
  width,
  collapsed,
  onWidthChange,
  onCollapsedChange,
  children,
}: ChatPanelProps) {
  const dragStart = useRef<{ x: number; width: number } | null>(null);
  // A press that moved is a drag, and its click must not also step the width.
  const dragged = useRef(false);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Alt, Ctrl and Cmd with an arrow are browser shortcuts (e.g. Alt+Left goes back).
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = widthAfterKey(width, event.key);
    if (next === null) return;
    event.preventDefault();
    onWidthChange(next);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, width };
    dragged.current = false;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    // The handle is on the left edge, so moving left widens the panel.
    const moved = dragStart.current.x - event.clientX;
    // A tremor of the hand is not a drag.
    if (!dragged.current && Math.abs(moved) < DRAG_THRESHOLD) return;
    dragged.current = true;
    onWidthChange(clampPanelWidth(dragStart.current.width + moved));
  }

  // A click without a drag, for those who can't drag (WCAG 2.5.7).
  function onClick() {
    if (!dragged.current) onWidthChange(widthAfterClick(width));
  }

  // Fires on release and on cancel, so a drag can't outlive the press.
  function onLostPointerCapture() {
    dragStart.current = null;
  }

  return (
    <aside
      id="assistant"
      tabIndex={-1}
      aria-label="Assistant"
      style={{ "--panel-w": `${width}px` }}
      className={cn(
        "relative flex shrink-0 flex-col gap-3 border-t border-line bg-surface p-4 outline-none lg:sticky lg:top-(--header-h) lg:h-[calc(100dvh-var(--header-h))] lg:self-start lg:border-t-0",
        collapsed
          ? "lg:w-14 lg:items-center lg:border-l lg:px-2"
          : "lg:w-(--panel-w)",
      )}
    >
      {collapsed ? null : (
        // A focusable separator with aria-valuenow is an interactive window splitter (WAI-ARIA);
        // jsx-a11y does not model it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize assistant"
          aria-controls="assistant"
          aria-valuenow={width}
          aria-valuemin={PANEL_MIN}
          aria-valuemax={PANEL_MAX}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          onKeyDown={onKeyDown}
          title="Drag or click to resize"
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onLostPointerCapture={onLostPointerCapture}
          className="group absolute inset-y-0 left-0 hidden w-6 -translate-x-1/2 cursor-col-resize touch-none justify-center outline-offset-0 lg:flex"
        >
          <span
            className="h-full w-px bg-line forced-colors:bg-[CanvasText]"
            aria-hidden="true"
          />
          <span
            className="absolute top-1/2 h-8 w-1 -translate-y-1/2 rounded-pill bg-control transition-colors group-hover:bg-accent forced-colors:bg-[CanvasText] forced-colors:group-hover:bg-[Highlight]"
            aria-hidden="true"
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <h2
          className={cn(
            "text-lead font-semibold text-ink",
            collapsed && "sr-only",
          )}
        >
          Assistant
        </h2>
        <Button
          variant="ghost"
          aria-expanded={!collapsed}
          aria-controls="assistant-body"
          title={collapsed ? "Expand assistant" : "Collapse assistant"}
          onClick={() => onCollapsedChange(!collapsed)}
        >
          {collapsed ? (
            <ChevronsLeft aria-hidden="true" className="size-4" />
          ) : (
            <ChevronsRight aria-hidden="true" className="size-4" />
          )}
          <span className="lg:sr-only">
            {collapsed ? "Expand assistant" : "Collapse assistant"}
          </span>
        </Button>
      </div>
      <div
        id="assistant-body"
        hidden={collapsed}
        className="flex min-h-0 flex-1 flex-col"
      >
        {children}
      </div>
    </aside>
  );
}
