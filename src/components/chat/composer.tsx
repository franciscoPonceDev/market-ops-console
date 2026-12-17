"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";

export function Composer({
  busy,
  onAsk,
  onStop,
  onSettle,
  describedBy,
  inputRef,
}: {
  busy: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
  /** Called when an answer ends while the Stop/Send button still has focus. */
  onSettle: () => void;
  /** Id of the text saying what a question is about. */
  describedBy?: string;
  /** For putting focus in the box from outside. */
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [text, setText] = useState("");

  const form = useRef<HTMLFormElement>(null);
  const wasBusy = useRef(false);
  // Layout effect, so focus moves in the same commit as the finished answer.
  useLayoutEffect(() => {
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
        ref={inputRef}
        placeholder="Ask about the portfolio"
        type="text"
        aria-describedby={describedBy}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-8 min-w-0 flex-1 rounded-control border border-control bg-surface px-3 text-body text-ink placeholder:text-muted"
      />
      {/* Not a submit button: Enter in the input must never press Stop. */}
      <Button
        variant={busy ? "secondary" : "primary"}
        onClick={(event) => {
          // A double-click's second click would undo the first.
          if (event.detail > 1) return;
          if (busy) onStop();
          else form.current?.requestSubmit();
        }}
      >
        {busy ? "Stop" : "Send"}
      </Button>
    </form>
  );
}
