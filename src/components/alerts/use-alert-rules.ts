import { useMutation, useQuery } from "@tanstack/react-query";
import { alertSettingsSchema, type AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";

const KEY = ["alert-rules"];

export function useAlertRules(dataset: Dataset) {
  return useQuery({
    queryKey: KEY,
    queryFn: async ({ signal }) => {
      const res = await fetch("/api/alerts", { signal });
      if (!res.ok) throw new Error(`Alert rules: ${res.status}`);
      return alertSettingsSchema(dataset).parse(await res.json()).rules;
    },
    // A failed load is offered back to the reader at once, with a Retry button.
    retry: false,
    staleTime: Infinity,
  });
}

/** Saves the list, showing it at once and putting the old one back if the server refuses. */
export function useSaveAlertRules() {
  return useMutation({
    mutationFn: async ({
      rules,
      fail,
    }: {
      rules: AlertRule[];
      fail: boolean;
    }) => {
      const res = await fetch(fail ? "/api/alerts?fail=1" : "/api/alerts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
      });
      if (!res.ok) throw new Error(`Saving alert rules: ${res.status}`);
    },
    onMutate: async ({ rules }, { client }) => {
      await client.cancelQueries({ queryKey: KEY });
      const previous = client.getQueryData<AlertRule[]>(KEY);
      client.setQueryData(KEY, rules);
      return { previous };
    },
    onError: (_error, _rules, result, { client }) => {
      client.setQueryData(KEY, result?.previous);
    },
    onSettled: (_data, _error, _rules, _result, { client }) =>
      client.invalidateQueries({ queryKey: KEY }),
  });
}
