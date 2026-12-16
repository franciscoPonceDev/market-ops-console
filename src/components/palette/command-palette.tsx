"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAsker } from "@/components/shell/assistant-bridge";
import { Button } from "@/components/ui/button";
import { goToView } from "@/lib/go-to-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { serializeParams } from "@/lib/search-params";
import { VIEW_HEADING_ID } from "@/lib/view-heading";
import type { CommandDialog, PaletteAction } from "./command-dialog";
import { placeHref, placeItems } from "./palette-items";

const load = () => import("./command-dialog");

/** Focus goes back where it was, or to the view heading if that place is gone. */
function restoreFocus(origin: Element | null, options?: FocusOptions) {
  if (
    origin instanceof HTMLElement &&
    origin !== document.body &&
    origin.isConnected
  )
    origin.focus(options);
  else document.getElementById(VIEW_HEADING_ID)?.focus(options);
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
  const query = serializeParams(search, { mode: action.mode });
  window.history.replaceState(null, "", `${pathname}${query}${hash}`);
  // What the page shows differs between modes, so don't return into it.
  restoreFocus(origin?.closest("main") ? null : origin);
}

/** The header's search button and the Ctrl/Cmd+K palette it opens. */
export function CommandPalette({ dataset }: { dataset: Dataset }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const { busy, ask, show } = useAsker();
  const [Dialog, setDialog] = useState<typeof CommandDialog | null>(null);
  const origin = useRef<Element | null>(null);
  // Run after the dialog closes, so that focus and scrolling act on the page.
  const chosen = useRef<PaletteAction | null>(null);

  /** Says whether it loaded. A failed one is fetched again the next time. */
  const fetchDialog = useCallback(async () => {
    try {
      const { CommandDialog } = await load();
      setDialog(() => CommandDialog);
      return true;
    } catch (error) {
      console.error("Command palette failed to load", error);
      return false;
    }
  }, []);

  // Fetched ahead, so nothing typed after the shortcut lands in the old field.
  useEffect(() => {
    const timer = window.setTimeout(() => void fetchDialog(), 1000);
    return () => window.clearTimeout(timer);
  }, [fetchDialog]);

  const openFrom = useCallback(
    (from: Element | null) => {
      origin.current = from;
      chosen.current = null;
      setFailed(false);
      setOpen(true);
      void fetchDialog().then((loaded) => {
        if (loaded) return;
        // Or it would open by itself once a later fetch works.
        setOpen(false);
        setFailed(true);
      });
    },
    [fetchDialog],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // Until the dialog has loaded, nothing else handles Escape.
      if (event.key === "Escape" && !Dialog) setOpen(false);
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.altKey || event.shiftKey || event.repeat) return;
      if (event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (open) setOpen(false);
      else openFrom(document.activeElement);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, openFrom, Dialog]);

  return (
    <>
      <Button
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onPointerEnter={() => void fetchDialog()}
        onFocus={() => void fetchDialog()}
        // Safari doesn't focus a clicked button, so the event says where to return.
        onClick={(event) => openFrom(event.currentTarget)}
      >
        <Search aria-hidden="true" className="size-4" />
        Search markets
        <kbd aria-hidden="true" className="hidden text-muted xl:inline">
          Ctrl K
        </kbd>
      </Button>
      {failed ? (
        // Short, so it fits beside the button where the header's height is fixed.
        <p role="alert" className="text-body text-off-track-text">
          {"Search couldn't load."}
        </p>
      ) : null}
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
            // Nothing was chosen, so the page stays where it was scrolled.
            if (!action) restoreFocus(origin.current, { preventScroll: true });
            else if (action.type === "ask") ask(action.question);
            else run(dataset, action, origin.current);
          }}
        />
      ) : null}
    </>
  );
}
