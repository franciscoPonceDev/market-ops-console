"use client";

import { catchError, type ErrorInfo } from "next/error";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isChunkLoadError } from "@/lib/chunk-error";

/** The error that Try again was pressed on, until focus has been placed. */
type Pending = { error: unknown } | null;

type Props = {
  /** The card's title, kept above the message where it has one. */
  title?: string;
  titleId?: string;
  /** "inline" is a single line, for the header. */
  variant?: "card" | "inline";
  /** Called by Reload page. Defaults to reloading the page. */
  onReload?: () => void;
  pending: RefObject<Pending>;
  onRetry: (error: unknown) => void;
};

function Message({
  info,
  onReload,
  pending,
  onRetry,
}: Pick<Props, "onReload" | "pending" | "onRetry"> & { info: ErrorInfo }) {
  // Code that failed to download stays failed in React.lazy, so it needs a new page, not another try.
  const lost = isChunkLoadError(info.error);
  const button = useRef<HTMLButtonElement>(null);
  // It failed again after Try again: the button that was pressed is gone, so the new one takes focus.
  useEffect(() => {
    const waiting = pending.current;
    if (waiting && waiting.error !== info.error) {
      pending.current = null;
      button.current?.focus();
    }
  });
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p role="alert" className="text-body text-off-track-text">
        {"Couldn't show this card."}
      </p>
      <Button
        ref={button}
        onClick={() => {
          if (lost) (onReload ?? (() => window.location.reload()))();
          else {
            onRetry(info.error);
            info.retry();
          }
        }}
      >
        {lost ? "Reload page" : "Try again"}
      </Button>
    </div>
  );
}

const Catch = catchError(
  (
    { title, titleId, variant = "card", onReload, pending, onRetry }: Props,
    info: ErrorInfo,
  ) => {
    const message = (
      <Message
        info={info}
        onReload={onReload}
        pending={pending}
        onRetry={onRetry}
      />
    );
    if (variant === "inline") return message;
    const body = <div className="px-(--card-inset) py-3">{message}</div>;
    return title && titleId ? (
      <Card title={title} titleId={titleId} level={3}>
        {body}
      </Card>
    ) : (
      <div className="rounded-card border border-line bg-surface">{body}</div>
    );
  },
);

/** After a successful Try again, focus goes to the recovered card's heading, or the card itself. */
function FocusRecovered({ pending }: { pending: RefObject<Pending> }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!pending.current) return;
    pending.current = null;
    const card = marker.current?.previousElementSibling;
    const target = card?.matches("h1,h2,h3,h4")
      ? card
      : (card?.querySelector("h1,h2,h3,h4") ?? card);
    if (target instanceof HTMLElement) {
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus();
    }
  }, [pending]);
  return <span ref={marker} hidden />;
}

/**
 * Contains a failure to one part of the page. It adds no element while nothing fails.
 * The message never includes the error's own text. Wrap one element, so focus can find the card after a retry.
 */
export function ErrorBoundary({
  children,
  ...props
}: { children: ReactNode } & Omit<Props, "pending" | "onRetry">) {
  const pending = useRef<Pending>(null);
  // The hidden marker that moves focus is only added once something has been retried.
  const [retried, setRetried] = useState(false);
  return (
    <Catch
      {...props}
      pending={pending}
      onRetry={(error) => {
        pending.current = { error };
        setRetried(true);
      }}
    >
      {children}
      {retried ? <FocusRecovered pending={pending} /> : null}
    </Catch>
  );
}
