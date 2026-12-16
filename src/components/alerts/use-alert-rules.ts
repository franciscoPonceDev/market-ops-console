import { useQuery } from "@tanstack/react-query";
import { alertSettingsSchema } from "@/lib/schemas/alerts";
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
