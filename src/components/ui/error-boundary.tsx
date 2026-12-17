"use client";

import { catchError, type ErrorInfo } from "next/error";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isChunkLoadError } from "@/lib/chunk-error";
import { reportError } from "@/lib/report-error";

/** What the page shows. When it changes, parts that failed are tried again: Next only does that for a new pathname, and views here differ in the query. */
export const ErrorResetKey = createContext("");

/** The error that Try again was pressed on, until focus has been placed. */
type Pending = { error: unknown } | null;

type Props = {
  /** The card's title, kept above the message where it has one. */
  title?: string;
  /** "inline" is a single line, for the header. */
  variant?: "card" | "inline";
  /** What to say. Defaults to the card wording. */
  message?: string;
  /** Called by Reload page. Defaults to reloading the page. */
  onReload?: () => void;
  /** True once, when this message is a new failure that follows a Try again. */
  failedAgain: (error: unknown) => boolean;
  onRetry: (error: unknown) => void;
};

function Message({
  info,
  title,
  onReload,
  failedAgain,
  onRetry,
  message = CARD_MESSAGE,
}: Pick<Props, "onReload" | "failedAgain" | "onRetry" | "message" | "title"> & {
  info: ErrorInfo;
}) {
  // Code that failed to download stays failed in React.lazy, so it needs a new page, not another try.
  const lost = isChunkLoadError(info.error);
  // Parts without a title are told apart by what they say.
  const name = title ?? message;
  // Once per failure: an effect keyed on the error, so a redraw of the message says nothing more.
  useEffect(() => {
    reportError(`Card failed: ${name}`, info.error);
  }, [name, info.error]);
  const button = useRef<HTMLButtonElement>(null);
  // It failed again after Try again: the button that was pressed is gone, so the new one takes focus.
  useEffect(() => {
    if (failedAgain(info.error)) button.current?.focus();
  });
  const resetKey = useContext(ErrorResetKey);
  const failedWith = useRef(resetKey);
  const { reset } = info;
  useEffect(() => {
    if (failedWith.current === resetKey) return;
    failedWith.current = resetKey;
    if (!lost) reset();
  }, [resetKey, lost, reset]);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p role="alert" className="text-body text-off-track-text">
        {message}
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

const CARD_MESSAGE = "Couldn't show this card.";

function TitledCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card title={title} titleId={useId()} level={3}>
      {children}
    </Card>
  );
}

const Catch = catchError(
  ({ title, variant = "card", ...rest }: Props, info: ErrorInfo) => {
    const line = <Message info={info} title={title} {...rest} />;
    if (variant === "inline") return line;
    const body = <div className="px-(--card-inset) py-3">{line}</div>;
    return title ? (
      <TitledCard title={title}>{body}</TitledCard>
    ) : (
      <div className="rounded-card border border-line bg-surface">{body}</div>
    );
  },
);

/** After a successful Try again, focus goes to the recovered card's heading, or the card itself. */
function FocusRecovered({ recovered }: { recovered: () => boolean }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!recovered()) return;
    const card = marker.current?.previousElementSibling;
    const target = card?.matches("h1,h2,h3,h4")
      ? card
      : (card?.querySelector("h1,h2,h3,h4") ?? card);
    if (target instanceof HTMLElement) {
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus();
    }
  }, [recovered]);
  return <span ref={marker} hidden />;
}

/**
 * Contains a failure to one part of the page. It adds no element while nothing fails.
 * The message never includes the error's own text. Wrap one element, so focus can find the card after a retry.
 */
export function ErrorBoundary({
  children,
  ...props
}: { children: ReactNode } & Omit<Props, "failedAgain" | "onRetry">) {
  const pending = useRef<Pending>(null);
  // Each is true once: a new failure after Try again, or the recovered card.
  const failedAgain = useCallback((error: unknown) => {
    if (!pending.current || pending.current.error === error) return false;
    pending.current = null;
    return true;
  }, []);
  const recovered = useCallback(() => {
    if (!pending.current) return false;
    pending.current = null;
    return true;
  }, []);
  // The hidden marker that moves focus is only added once something has been retried.
  const [retried, setRetried] = useState(false);
  return (
    <Catch
      {...props}
      failedAgain={failedAgain}
      onRetry={(error) => {
        pending.current = { error };
        setRetried(true);
      }}
    >
      {children}
      {retried ? <FocusRecovered recovered={recovered} /> : null}
    </Catch>
  );
}
