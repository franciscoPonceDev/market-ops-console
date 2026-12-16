"use client";

import { Search } from "lucide-react";
import { createSerializer } from "nuqs";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAsker } from "@/components/shell/assistant-bridge";
import { Button } from "@/components/ui/button";
import { goToView } from "@/lib/go-to-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { searchParams } from "@/lib/search-params";
import { VIEW_HEADING_ID } from "@/lib/view-heading";
import type { CommandDialog, PaletteAction } from "./command-dialog";
import { placeHref, placeItems } from "./palette-items";

const load = () => import("./command-dialog");

const serialize = createSerializer(searchParams);

/** Focus goes back where it was, or to the view heading if that place is gone. */
function restoreFocus(origin: Element | null) {
  if (
    origin instanceof HTMLElement &&
    origin !== document.body &&
    origin.isConnected
  )
    origin.focus();
  else document.getElementById(VIEW_HEADING_ID)?.focus();
}

/** Does what was chosen. The URL is read now, as it may have changed while the palette was open. */
function run(
  dataset: Dataset,
  action: Exclude<PaletteAction, { type: "ask" }>,
  origin: Element | null,
) {
  const { pathname, search, hash } = window.location;
  if (action.type === "place") {
    const item = placeItems(dataset, search).find((i) => i.id === action.id);
    if (item) goToView(placeHref(dataset, item.node, search));
    return;
  }
  // The path is spelled out: the default mode leaves no query, and "" would change nothing.
  const query = serialize(search, { mode: action.mode });
  window.history.replaceState(null, "", `${pathname}${query}${hash}`);
  // What the page shows differs between modes, so don't return into it.
  restoreFocus(origin?.closest("main") ? null : origin);
}

/** The header's search button and the Ctrl/Cmd+K palette it opens. */
export function CommandPalette({ dataset }: { dataset: Dataset }) {
  const [open, setOpen] = useState(false);
  const { busy, ask, show } = useAsker();
  const [Dialog, setDialog] = useState<typeof CommandDialog | null>(null);
  const origin = useRef<Element | null>(null);
  // Run after the dialog closes, so that focus and scrolling act on the page.
  const chosen = useRef<PaletteAction | null>(null);

  const fetchDialog = useCallback(
    () => void load().then((m) => setDialog(() => m.CommandDialog)),
    [],
  );

  // Fetched ahead, so nothing typed after the shortcut lands in the old field.
  useEffect(() => {
    const timer = window.setTimeout(fetchDialog, 1000);
    return () => window.clearTimeout(timer);
  }, [fetchDialog]);

  const openFrom = useCallback(
    (from: Element | null) => {
      origin.current = from;
      chosen.current = null;
      fetchDialog();
      setOpen(true);
    },
    [fetchDialog],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.altKey || event.shiftKey || event.repeat) return;
      if (event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (open) setOpen(false);
      else openFrom(document.activeElement);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, openFrom]);

  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onPointerEnter={fetchDialog}
        onFocus={fetchDialog}
        // Safari doesn't focus a clicked button, so the event says where to return.
        onClick={(event) => openFrom(event.currentTarget)}
      >
        <Search aria-hidden="true" className="size-4" />
        Search markets
        <kbd aria-hidden="true" className="hidden text-muted xl:inline">
          Ctrl K
        </kbd>
      </Button>
      {Dialog ? (
        <Dialog
          open={open}
          dataset={dataset}
          busy={busy}
          onOpenChange={setOpen}
          onChoose={(action) => {
            chosen.current = action;
            // Now, so the panel is visible by the time it takes focus.
            if (action.type === "ask") show();
            setOpen(false);
          }}
          onClosed={() => {
            const action = chosen.current;
            chosen.current = null;
            if (!action) restoreFocus(origin.current);
            else if (action.type === "ask") ask(action.question);
            else run(dataset, action, origin.current);
          }}
        />
      ) : null}
    </>
  );
}
