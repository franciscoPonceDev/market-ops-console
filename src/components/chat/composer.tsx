"use client";

import { ArrowUp, Square } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";
import { QUESTION_MAX_LENGTH } from "@/lib/schemas/chat";

/** Browsers that can't size a text area to its text (field-sizing) are resized by hand. */
const SIZES_ITSELF =
  typeof CSS !== "undefined" && CSS.supports("field-sizing", "content");

export function Composer({
  busy,
  onAsk,
  onStop,
  onSettle,
  describedBy,
  inputRef,
  chip,
}: {
  busy: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
  /** Called when an answer ends while the Stop/Send button still has focus. */
  onSettle: () => void;
  /** Id of the text saying what a question is about. */
  describedBy?: string;
  /** For putting focus in the box from outside. */
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  /** Says what the question is about; sits at the lower left of the box. */
  chip?: ReactNode;
}) {
  const [text, setText] = useState("");

  const form = useRef<HTMLFormElement>(null);
  const area = useRef<HTMLTextAreaElement | null>(null);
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

  // Fallback for browsers without field-sizing: grow to the text, up to about six lines.
  useLayoutEffect(() => {
    const el = area.current;
    if (SIZES_ITSELF || !el) return;
    el.style.height = "auto";
    const line = parseFloat(getComputedStyle(el).lineHeight) || 0;
    const limit = line ? line * 6 : Infinity;
    el.style.height = `${Math.min(el.scrollHeight, limit)}px`;
  }, [text]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    onAsk(text);
    setText("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter that confirms accented or Asian text is not a send. Safari reports it as keyCode 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    form.current?.requestSubmit();
  }

  return (
    <form
      ref={form}
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-card border border-control bg-surface p-2 transition-colors hover:border-ink has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-(--focus)"
    >
      <label htmlFor="chat-input" className="sr-only">
        Ask about the portfolio
      </label>
      <textarea
        id="chat-input"
        ref={(el) => {
          area.current = el;
          if (inputRef) inputRef.current = el;
        }}
        rows={1}
        maxLength={QUESTION_MAX_LENGTH}
        placeholder="Ask about the portfolio"
        aria-describedby={describedBy}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        className="max-h-[6lh] min-h-8 w-full resize-none bg-transparent outline-none px-1 py-1 text-body text-ink [field-sizing:content] placeholder:text-muted"
      />
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">{chip}</div>
        {/* Not a submit button: Enter in the box must never press Stop. */}
        <Button
          variant={busy ? "secondary" : "primary"}
          aria-label={busy ? "Stop" : "Send"}
          title={busy ? "Stop" : "Send"}
          shape="round"
          onClick={(event) => {
            // A double-click's second click would undo the first.
            if (event.detail > 1) return;
            if (busy) onStop();
            else form.current?.requestSubmit();
          }}
        >
          {busy ? (
            <Square aria-hidden="true" className="size-3.5 fill-current" />
          ) : (
            <ArrowUp aria-hidden="true" className="size-4" />
          )}
        </Button>
      </div>
    </form>
  );
}
