import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { useState, type ComponentProps, type ReactNode } from "react";
import type { Dataset } from "@/lib/schemas/dataset";
import { MODES, serializeParams, type Mode } from "@/lib/search-params";
import { useViewParams } from "@/lib/use-view-params";
import { filterPlaces, placeItems } from "./palette-items";

export type PaletteAction =
  | { type: "place"; id: string }
  | { type: "mode"; mode: Mode }
  | { type: "ask"; question: string };

export type CommandDialogProps = {
  open: boolean;
  dataset: Dataset;
  /** An answer is in progress, so nothing else can be asked. */
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onChoose: (action: PaletteAction) => void;
  /** Runs once the dialog has gone; whoever opened it says where focus goes. */
  onClosed: () => void;
};

export function CommandDialog({
  open,
  dataset,
  busy,
  onOpenChange,
  onChoose,
  onClosed,
}: CommandDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-backdrop/60" />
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
          <Palette dataset={dataset} busy={busy} onChoose={onChoose} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Mounted only while the dialog is open, so it starts empty each time. */
function Palette({
  dataset,
  busy,
  onChoose,
}: Pick<CommandDialogProps, "dataset" | "busy" | "onChoose">) {
  const [query, setQuery] = useState("");
  // Followed, as Back can change the URL while the palette is open.
  const [params] = useViewParams();
  const places = filterPlaces(
    placeItems(dataset, serializeParams(params)),
    query,
  );
  const mode = MODES.find((m) => m !== params.mode) ?? MODES[0];
  const modeLabel = `Switch to ${mode} view`;
  const showMode = modeLabel.toLowerCase().includes(query.trim().toLowerCase());
  const count = places.length + (showMode ? 1 : 0);
  const question = query.trim();

  return (
    <Command
      label="Search places and commands"
      // Filtered here: cmdk's sorting would move an always-shown item to the top.
      shouldFilter={false}
      // Its Ctrl+K would move the highlight instead of closing the palette.
      vimBindings={false}
      loop
      className="flex flex-col gap-2"
    >
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder="Search places and commands"
        className="min-h-8 w-full rounded-control border border-control bg-surface px-3 text-body text-ink"
      />
      <Command.List label="Results" className="max-h-[60dvh] overflow-y-auto">
        {places.length > 0 ? (
          <Group heading="Go to">
            {places.map((place) => (
              <Item
                key={place.id}
                value={place.id}
                onSelect={() => onChoose({ type: "place", id: place.id })}
              >
                {place.label}
              </Item>
            ))}
          </Group>
        ) : null}
        {showMode ? (
          <Group heading="View">
            <Item
              value="mode"
              onSelect={() => onChoose({ type: "mode", mode })}
            >
              {modeLabel}
            </Item>
          </Group>
        ) : null}
        {question ? (
          <Group heading="Assistant">
            <Item
              // Remounted when it becomes available: cmdk only highlights an item as it's added.
              key={busy ? "busy" : "ready"}
              value="ask"
              disabled={busy}
              onSelect={() => onChoose({ type: "ask", question })}
            >
              {`Ask assistant: ${question}`}
            </Item>
          </Group>
        ) : null}
      </Command.List>
      <p role="status" className="px-3 text-body text-muted">
        {count === 0
          ? "No matches"
          : `${count} ${count === 1 ? "result" : "results"}`}
        {busy && question ? ". The assistant is still answering." : null}
      </p>
    </Command>
  );
}

function Group({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <Command.Group
      heading={heading}
      className="**:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:py-1 **:[[cmdk-group-heading]]:text-body **:[[cmdk-group-heading]]:text-muted"
    >
      {children}
    </Command.Group>
  );
}

function Item(props: ComponentProps<typeof Command.Item>) {
  return (
    <Command.Item
      {...props}
      className="flex min-h-8 cursor-pointer items-center rounded-control px-3 text-body text-ink aria-disabled:cursor-not-allowed aria-disabled:text-muted data-[selected=true]:bg-sunken data-[selected=true]:outline-2 data-[selected=true]:-outline-offset-2 data-[selected=true]:outline-focus"
    />
  );
}
