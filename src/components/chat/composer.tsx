"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { Button } from "@/components/ui/button";

/** The second click of a double-click lands on whatever the first one changed. */
const isRepeatClick = (event: MouseEvent) => event.detail > 1;

export function Composer({
  busy,
  onAsk,
  onStop,
  onSettle,
}: {
  busy: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
  /** Called when an answer ends while the Stop/Send button still has focus. */
  onSettle: () => void;
}) {
  const [text, setText] = useState("");

  const form = useRef<HTMLFormElement>(null);
  const wasBusy = useRef(false);
  useEffect(() => {
    // The button stays in place but turns from Stop into Send.
    const active = document.activeElement;
    if (
      wasBusy.current &&
      !busy &&
      active instanceof HTMLButtonElement &&
      form.current?.contains(active)
    )
      onSettle();
    wasBusy.current = busy;
  }, [busy, onSettle]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    onAsk(text);
    setText("");
  }

  return (
    <form ref={form} onSubmit={submit} className="flex gap-2">
      <label htmlFor="chat-input" className="sr-only">
        Ask about the portfolio
      </label>
      <input
        id="chat-input"
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-8 min-w-0 flex-1 rounded-control border border-control bg-surface px-3 text-body text-ink"
      />
      {busy ? (
        <Button
          onClick={(event) => {
            // Stopping turns this button into Send before the click has ended,
            // which would submit the draft.
            event.preventDefault();
            if (!isRepeatClick(event)) onStop();
          }}
        >
          Stop
        </Button>
      ) : (
        <Button
          type="submit"
          variant="primary"
          onClick={(event) => {
            if (isRepeatClick(event)) event.preventDefault();
          }}
        >
          Send
        </Button>
      )}
    </form>
  );
}
