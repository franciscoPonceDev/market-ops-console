"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { VIEW_HEADING_ID } from "@/lib/view-heading";
import type { CommandDialog } from "./command-dialog";

const load = () => import("./command-dialog");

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

/** The header's search button and the Ctrl/Cmd+K palette it opens. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [Dialog, setDialog] = useState<typeof CommandDialog | null>(null);
  const origin = useRef<Element | null>(null);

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
          onOpenChange={setOpen}
          onClosed={() => restoreFocus(origin.current)}
        />
      ) : null}
    </>
  );
}
