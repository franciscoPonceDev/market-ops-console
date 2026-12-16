"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function Composer({
  busy,
  onAsk,
  onStop,
}: {
  busy: boolean;
  onAsk: (question: string) => void;
  onStop: () => void;
}) {
  const [text, setText] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    onAsk(text);
    setText("");
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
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
        <Button onClick={onStop}>Stop</Button>
      ) : (
        <Button type="submit" variant="primary">
          Send
        </Button>
      )}
    </form>
  );
}
