import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { anySignal } from "@/lib/any-signal";
import { breaches, type AlertFlags } from "@/lib/alerts";
import { alertSettingsSchema, type AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";

export const ALERT_RULES_KEY = ["alert-rules"];

/** A hung server fails the load or the save after this long. Neither is retried, so this is the whole wait. */
const ALERTS_TIMEOUT_MS = 10_000;

export function useAlertRules<T = AlertRule[]>(
  dataset: Dataset,
  select?: (rules: AlertRule[]) => T,
) {
  return useQuery({
    select,
    queryKey: ALERT_RULES_KEY,
    queryFn: async ({ signal }) => {
      const res = await fetch("/api/alerts", {
        signal: anySignal([signal, AbortSignal.timeout(ALERTS_TIMEOUT_MS)]),
      });
      if (!res.ok) throw new Error(`Alert rules: ${res.status}`);
      return alertSettingsSchema(dataset).parse(await res.json()).rules;
    },
    // A failed load is offered back to the reader at once, with a Retry button.
    retry: false,
    staleTime: Infinity,
  });
}

type Submit = { rules: AlertRule[]; fail: boolean };

/** Saves the list, showing it at once and putting the old one back if the server refuses. */
export function useSaveAlertRules() {
  return useMutation({
    mutationKey: ["save-alert-rules"],
    mutationFn: async ({ rules, fail }: Submit) => {
      const res = await fetch(fail ? "/api/alerts?fail=1" : "/api/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
        signal: AbortSignal.timeout(ALERTS_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`Saving alert rules: ${res.status}`);
    },
    onMutate: async ({ rules }, { client }) => {
      await client.cancelQueries({ queryKey: ALERT_RULES_KEY });
      const previous = client.getQueryData<AlertRule[]>(ALERT_RULES_KEY);
      client.setQueryData(ALERT_RULES_KEY, rules);
      return { previous };
    },
    onError: (_error, _rules, result, { client }) => {
      client.setQueryData(ALERT_RULES_KEY, result?.previous);
    },
    // Not returned: the result would wait for the reload, and a stuck reload would hide it.
    onSettled: (_data, _error, _rules, _result, { client }) => {
      void client.invalidateQueries({ queryKey: ALERT_RULES_KEY });
    },
  });
}

/**
 * Saves one list at a time. A submit during a save waits for it, and only the newest waiting one is sent.
 * Not the mutation's own `scope`: it would remember the rules to roll back to while an earlier save could still fail.
 */
export function useAlertRulesSaver() {
  const { mutate, status, reset } = useSaveAlertRules();
  const waiting = useRef<Submit | null>(null);
  // The last submit not settled yet, as text. Null when nothing is being saved.
  const newest = useRef<string | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);

  const run = (next: Submit) =>
    mutate(next, {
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
    const saving = newest.current !== null;
    newest.current = key;
    if (saving) {
      waiting.current = next;
      setIsWaiting(true);
    } else run(next);
  };

  // Pending until the last submit settles, so an earlier one never says "saved" for it.
  return { submit, reset, status: isWaiting ? "pending" : status };
}

/** The markets breaching a saved rule; undefined while loading or when there are none. Its reader redraws only when the flags change. */
export function useAlertFlags(
  dataset: Dataset,
  { period, productId }: { period: string; productId?: string },
): AlertFlags | undefined {
  // A plain object, not a Map, so the query keeps its identity when nothing changed.
  const select = useCallback(
    (rules: AlertRule[]): AlertFlags | undefined => {
      const found = breaches(dataset, rules, { period, productId });
      if (found.size === 0) return undefined;
      return Object.fromEntries(
        [...found].map(([id, own]) => [id, own[0]?.rule.severity]),
      );
    },
    [dataset, period, productId],
  );
  return useAlertRules(dataset, select).data;
}
