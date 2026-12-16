import type { KeyboardEvent, PointerEvent } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  PANEL_MAX,
  PANEL_MIN,
  clampPanelWidth,
  widthAfterKey,
} from "./panel-width";

export type ChatPanelProps = {
  width: number;
  collapsed: boolean;
  onWidthChange: (width: number) => void;
  onCollapsedChange: (collapsed: boolean) => void;
};

export function ChatPanel({
  width,
  collapsed,
  onWidthChange,
  onCollapsedChange,
}: ChatPanelProps) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = widthAfterKey(width, event.key);
    if (next === null) return;
    event.preventDefault();
    onWidthChange(next);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const panel = event.currentTarget.closest("aside");
    if (!panel) return;
    // The handle is on the left edge, so width is the distance to the right edge.
    onWidthChange(
      clampPanelWidth(panel.getBoundingClientRect().right - event.clientX),
    );
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return (
    <aside
      id="assistant"
      tabIndex={-1}
      aria-label="Assistant"
      style={{ "--panel-w": `${width}px` }}
      className={cn(
        "relative flex shrink-0 flex-col gap-3 border-t border-line bg-surface p-4 outline-none lg:border-t-0 lg:border-l",
        collapsed ? "lg:w-14 lg:items-center lg:px-2" : "lg:w-(--panel-w)",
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
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="group absolute inset-y-0 -left-3 hidden w-6 cursor-col-resize touch-none justify-center focus-visible:outline-2 focus-visible:outline-focus lg:flex"
        >
          <span className="h-full w-0.5 bg-control" aria-hidden="true" />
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
          onClick={() => onCollapsedChange(!collapsed)}
        >
          {collapsed ? (
            <ChevronsLeft aria-hidden="true" className="size-4" />
          ) : (
            <ChevronsRight aria-hidden="true" className="size-4" />
          )}
          <span className={cn(collapsed && "lg:sr-only")}>
            {collapsed ? "Expand assistant" : "Collapse assistant"}
          </span>
        </Button>
      </div>
      <div
        id="assistant-body"
        hidden={collapsed}
        className="text-body text-muted"
      >
        <p>Answers to your questions will appear here.</p>
      </div>
    </aside>
  );
}
