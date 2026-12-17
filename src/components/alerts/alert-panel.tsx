"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { TEXT_LINK } from "@/components/ui/text-link";
import { breaches, RULE_METRIC_LABELS, type Breach } from "@/lib/alerts";
import { formatPercent, formatSignedPercent } from "@/lib/format";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import { marketsFor, type Node } from "@/lib/selectors";
import { AlertFlag } from "./alert-flag";
import { AlertForm } from "./alert-form";
import { SaveMessage } from "./save-message";
import { useAlertRules, useSaveAlertRules } from "./use-alert-rules";

function describeBreach({ rule, value }: Breach): string {
  const format = rule.metric === "growth" ? formatSignedPercent : formatPercent;
  return `${RULE_METRIC_LABELS[rule.metric]} ${format(value)} is ${rule.operator} ${format(rule.threshold)}`;
}

/** The alert rules, and the markets in view that breach them. */
export function AlertPanel({
  dataset,
  node,
  period,
  hrefFor,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  hrefFor: (node: Node) => string;
}) {
  const { data: rules, isError, refetch } = useAlertRules(dataset);
  const { productId } = node;
  const save = useSaveAlertRules();
  // Once opened, the form stays mounted and is only hidden, so its draft survives.
  const [editor, setEditor] = useState<"unopened" | "open" | "closed">(
    "unopened",
  );
  const open = editor === "open";
  // Retry and Dismiss disappear when pressed, so focus moves to something that stays.
  const bodyRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  // Saves never overlap: a submit during a save waits, and only the newest waiting one is sent.
  type Submit = { rules: AlertRule[]; fail: boolean };
  const waiting = useRef<Submit | null>(null);
  const newest = useRef<string | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);

  const run = (next: Submit) =>
    save.mutate(next, {
      onSettled: () => {
        const following = waiting.current;
        waiting.current = null;
        if (following) run(following);
        else {
          newest.current = null;
          setIsWaiting(false);
        }
      },
    });

  const submit = (next: Submit) => {
    const key = JSON.stringify(next);
    // The same rules again, as with a double click, change nothing.
    if (key === newest.current) return;
    newest.current = key;
    if (save.isPending || waiting.current) {
      waiting.current = next;
      setIsWaiting(true);
    } else run(next);
  };

  const content = () => {
    if (!rules)
      return isError ? (
        <>
          <p role="alert" className="text-body text-muted">
            Couldn’t load the alert rules.
          </p>
          <Button
            onClick={() => {
              bodyRef.current?.focus();
              void refetch();
            }}
          >
            Retry
          </Button>
        </>
      ) : (
        <p className="text-body text-muted">Loading alert rules…</p>
      );
    if (rules.length === 0)
      return <p className="text-body text-muted">No alert rules yet.</p>;
    const found = breaches(dataset, rules, { period, productId });
    const breaching = marketsFor(dataset, node).filter((m) => found.has(m.id));
    if (breaching.length === 0)
      return (
        <p className="text-body text-muted">
          {found.size === 0
            ? "No market breaches a rule."
            : "No market in view breaches a rule."}
        </p>
      );
    return (
      <ul aria-labelledby="alerts" className="@container flex w-full flex-col">
        {breaching.map((market) => (
          <li
            key={market.id}
            // From 40rem the name and its breaches share a row, with the same columns as Top risks so the two cards match.
            className="border-b border-line py-2 last:border-b-0 @min-[40rem]:grid @min-[40rem]:grid-cols-[12rem_1fr] @min-[40rem]:items-center @min-[40rem]:gap-x-3"
          >
            <InPlaceLink
              href={hrefFor({ marketId: market.id, productId })}
              className={TEXT_LINK}
            >
              {market.name}
            </InPlaceLink>
            {found.get(market.id)?.map((breach, index) => (
              <p
                key={index}
                className="flex items-center gap-2 text-body text-ink @min-[40rem]:col-start-2"
              >
                <AlertFlag severity={breach.rule.severity} />
                {describeBreach(breach)}
              </p>
            ))}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <Card title="Alerts" titleId="alerts" level={3}>
      <div
        ref={bodyRef}
        role="group"
        aria-labelledby="alerts"
        tabIndex={-1}
        className="flex flex-col items-start gap-2 px-(--card-inset) py-2"
      >
        {content()}
        {rules ? (
          <>
            <Button
              ref={editRef}
              aria-expanded={open}
              onClick={() => setEditor(open ? "closed" : "open")}
            >
              Edit rules
            </Button>
            {editor === "unopened" ? null : (
              <div hidden={!open} className="w-full">
                <AlertForm
                  dataset={dataset}
                  saved={rules}
                  saving={save.isPending || isWaiting}
                  onSave={(next, fail) => submit({ rules: next, fail })}
                />
              </div>
            )}
          </>
        ) : null}
        <SaveMessage
          status={isWaiting ? "pending" : save.status}
          onDismiss={() => {
            editRef.current?.focus();
            save.reset();
          }}
        />
      </div>
    </Card>
  );
}
