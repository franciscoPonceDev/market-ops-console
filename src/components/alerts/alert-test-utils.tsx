import { onlineManager } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { onTestFinished } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Node } from "@/lib/selectors";
import { alertsApi } from "@/mocks/alerts";
import { server } from "@/mocks/server";
import { AlertPanel } from "./alert-panel";
import { QueryProvider } from "@/components/query-provider";

/** Attainment at May 2026 puts Germany and others under this. */
export const rule: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: 100,
  scope: "market:de",
  severity: "critical",
};

export function useAlertsApi(rules: AlertRule[] = []) {
  const api = alertsApi(rules);
  server.use(...api.handlers);
  return api;
}

/** The browser reports no connection, and every request fails. */
export function goOffline() {
  onlineManager.setOnline(false);
  onTestFinished(() => onlineManager.setOnline(true));
  server.use(http.all("*/api/alerts", () => HttpResponse.error()));
}

export async function openForm() {
  await userEvent.click(
    await screen.findByRole("button", { name: "Edit rules" }),
  );
  await screen.findByRole("button", { name: "Save rules" });
}

export function renderPanel({
  node = {},
  period = dataset.meta.latestPeriod,
}: { node?: Node; period?: string } = {}) {
  const panel = (props: { node: Node; period: string }) => (
    <QueryProvider>
      <AlertPanel
        dataset={dataset}
        {...props}
        hrefFor={({ marketId }) => `?market=${marketId}`}
      />
    </QueryProvider>
  );
  const view = render(panel({ node, period }));
  return {
    ...view,
    show: (next: { node?: Node; period?: string }) =>
      view.rerender(panel({ node, period, ...next })),
  };
}
