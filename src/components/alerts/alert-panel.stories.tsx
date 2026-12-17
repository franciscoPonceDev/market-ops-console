import preview from "../../../.storybook/preview";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import data from "@/data/data.json";
import type { AlertRule } from "@/lib/schemas/alerts";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { AlertPanel } from "./alert-panel";
import { ALERT_RULES_KEY } from "./use-alert-rules";

const dataset = DatasetSchema.parse(data);

/** Storybook has no rules endpoint, so the cache starts with them. */
function withRules(rules: AlertRule[]) {
  const client = new QueryClient();
  client.setQueryData(ALERT_RULES_KEY, rules);
  return (
    <QueryClientProvider client={client}>
      <AlertPanel
        dataset={dataset}
        node={{}}
        period={dataset.meta.latestPeriod}
        hrefFor={({ marketId }) => `?market=${marketId}`}
      />
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Alerts/AlertPanel",
});

export const NoRules = meta.story({ render: () => withRules([]) });

export const Breaching = meta.story({
  render: () =>
    withRules([
      {
        metric: "attainment",
        operator: "below",
        threshold: 95,
        scope: "all",
        severity: "critical",
      },
    ]),
});
