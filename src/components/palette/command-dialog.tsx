import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { useState } from "react";

export type CommandDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs once the dialog has gone; whoever opened it says where focus goes. */
  onClosed: () => void;
};

export function CommandDialog({
  open,
  onOpenChange,
  onClosed,
}: CommandDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-backdrop" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            // Without a Dialog.Trigger, Radix would leave focus on the page body.
            event.preventDefault();
            onClosed();
          }}
          className="fixed inset-x-3 top-[10dvh] z-40 mx-auto max-w-lg rounded-card border border-line bg-surface p-2 outline-none"
        >
          <Dialog.Title className="sr-only">Command palette</Dialog.Title>
          <Palette />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Mounted only while the dialog is open, so it starts empty each time. */
function Palette() {
  const [query, setQuery] = useState("");
  return (
    <Command
      label="Search places and commands"
      shouldFilter={false}
      vimBindings={false}
      loop
    >
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder="Search places and commands"
        className="min-h-8 w-full rounded-control border border-control bg-surface px-3 text-body text-ink"
      />
      <Command.List label="Results" />
    </Command>
  );
}
