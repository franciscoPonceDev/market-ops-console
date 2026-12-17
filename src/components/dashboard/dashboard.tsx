"use client";

import dynamic from "next/dynamic";
import { createSerializer } from "nuqs";
import { useCallback, useEffect, useRef } from "react";
import { AlertFlag } from "@/components/alerts/alert-flag";
import { AlertPanel } from "@/components/alerts/alert-panel";
import { AlertsProvider } from "@/components/alerts/alerts-provider";
import {
  useAlertFlags,
  useAlertRules,
} from "@/components/alerts/use-alert-rules";
import { CompareRadar } from "@/components/charts/compare-radar";
import { HeatMap } from "@/components/charts/heat-map";
import { MarketMap } from "@/components/charts/market-map";
import { LiveBar } from "@/components/live/live-bar";
import { useKeepFocus } from "@/components/live/use-keep-focus";
import { useAnnouncement } from "@/components/live/use-announcement";
import { useLive } from "@/components/live/use-live";
import { MarketsOverview } from "@/components/markets/markets-overview";
import { ProductsTable } from "@/components/markets/products-table";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { formatPeriod } from "@/lib/format";
import { nodeName, resolveCompare, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { searchParams } from "@/lib/search-params";
import { selectionHref } from "@/lib/selection";
import type { Node } from "@/lib/selectors";
import { useRawDisplayParams, useViewParams } from "@/lib/use-view-params";
import { focusLost, VIEW_HEADING_ID } from "@/lib/view-heading";
import { breadcrumbItems } from "./breadcrumb-items";
import { HealthHeader } from "./health-header";
import { StatusNote } from "./status-note";
import { TopRisks } from "./top-risks";

// The table and its libraries load only for analysts. The placeholder holds its height.
const FactTable = dynamic(
  () =>
    import("@/components/analyst/fact-table").then(
      (module) => module.FactTable,
    ),
  { loading: () => <div className="h-96 rounded-card bg-sunken" /> },
);

const serialize = createSerializer(searchParams);

/** A heat map cell links to its market in its own month. The function changes only with `search` or the product, so choosing another month leaves the cells alone. */
function useCellHref(search: string, productId: string | undefined) {
  return useCallback(
    (marketId: string, period: string) =>
      selectionHref({ marketId, productId, period }, search),
    [search, productId],
  );
}

/** Everything below the header that follows the URL. */
export function Dashboard({ dataset }: { dataset: Dataset }) {
  return (
    <AlertsProvider>
      <DashboardView dataset={dataset} />
    </AlertsProvider>
  );
}

function DashboardView({ dataset: published }: { dataset: Dataset }) {
  const live = useLive(published);
  const dataset = live.dataset;
  const [
    { region, market, product, period, mode, kpi, heat, compare },
    setParams,
  ] = useViewParams();
  const raw = useRawDisplayParams();
  const view = resolveView(dataset, {
    region,
    market,
    product,
    period,
    mode: raw.mode,
    kpi: raw.kpi,
    heat: raw.heat,
  });
  // Links carry the period always, and a mode, kpi or heat only when it isn't the default.
  const current = serialize({
    region,
    market,
    product,
    mode,
    kpi,
    heat,
    compare,
  });
  const hrefFor = (node: Node) =>
    selectionHref({ ...node, period: view.period }, current);
  const { marketId, productId } = view.node;
  const hrefAt = useCellHref(current, productId);
  const flags = useAlertFlags(dataset, { period: view.period, productId });
  const flag = marketId ? flags?.[marketId] : undefined;
  const rules = useAlertRules(published).data ?? [];
  const announcement = useAnnouncement({
    state: live.state,
    published,
    live: dataset,
    tick: live.tick,
    failing: live.failing,
    node: view.node,
    rules,
  });
  const compared = resolveCompare(dataset, view.node, compare);
  const ignored = [...view.ignored, ...compared.ignored];
  const radar = (
    <CompareRadar
      dataset={dataset}
      node={view.node}
      period={view.period}
      compare={compared}
      hrefFor={hrefFor}
      onCompare={(ids) => void setParams({ compare: ids })}
    />
  );
  const title = `${nodeName(dataset, view.node)}, ${formatPeriod(view.period)}`;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useKeepFocus(rootRef, headingRef, dataset);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const shownView = useRef<string | null>(null);
  // Keyed on the URL, not the resolved view: a link that spells out the same view still scrolls, so focus may be lost.
  const viewKey = JSON.stringify([region, market, product, period]);
  // After a view change, keep focus unless it was lost; then say the new view only if focus didn't move. Mode changes aren't view changes.
  useEffect(() => {
    const previous = shownView.current;
    shownView.current = viewKey;
    if (previous === null || previous === viewKey) return;
    const moved = focusLost();
    if (moved) headingRef.current?.focus({ preventScroll: true });
    if (statusRef.current) statusRef.current.textContent = moved ? "" : title;
  }, [viewKey, title]);

  return (
    <div ref={rootRef} className="flex flex-col gap-4">
      <h2
        ref={headingRef}
        id={VIEW_HEADING_ID}
        tabIndex={-1}
        className="text-title font-semibold text-ink lg:scroll-mt-(--header-h)"
      >
        {title}
      </h2>
      <p ref={statusRef} role="status" className="sr-only" />
      <LiveBar
        state={live.state}
        message={announcement}
        latestPeriod={published.meta.latestPeriod}
        onGoLive={live.goLive}
        onPause={live.pause}
        onTurnOff={live.turnOff}
      />
      {ignored.length > 0 ? (
        <p className="text-body text-muted">
          Ignored from this link:{" "}
          {ignored.map(({ param, value }) => `${param} “${value}”`).join(", ")}.
        </p>
      ) : null}
      {flag ? (
        <p className="flex items-center gap-2 text-body text-ink">
          <AlertFlag severity={flag} />
          Breaches an alert rule.
        </p>
      ) : null}
      <DrillBreadcrumb items={breadcrumbItems(dataset, view.node, hrefFor)} />
      <HealthHeader
        dataset={dataset}
        node={view.node}
        period={view.period}
        mode={mode}
        hrefFor={hrefFor}
        onSelectPeriod={(next) => void setParams({ period: next })}
        tintKey={live.state === "off" ? undefined : live.tick}
      />
      {mode === "executive" ? (
        <TopRisks
          dataset={dataset}
          node={view.node}
          period={view.period}
          hrefFor={hrefFor}
        />
      ) : null}
      <AlertPanel
        dataset={dataset}
        node={view.node}
        period={view.period}
        hrefFor={hrefFor}
      />
      {marketId ? (
        <>
          <StatusNote
            dataset={dataset}
            period={view.period}
            productId={productId}
          />
          <ProductsTable
            dataset={dataset}
            marketId={marketId}
            period={view.period}
            selectedProductId={productId}
            hrefFor={hrefFor}
          />
          {radar}
        </>
      ) : (
        <>
          <MarketMap
            dataset={dataset}
            node={view.node}
            period={view.period}
            kpi={kpi}
            flags={flags}
            hrefFor={hrefFor}
            onSelectKpi={(next) => void setParams({ kpi: next })}
          />
          <HeatMap
            dataset={dataset}
            node={view.node}
            period={view.period}
            metric={heat}
            hrefAt={hrefAt}
            onSelectMetric={(next) => void setParams({ heat: next })}
          />
          {radar}
          <MarketsOverview
            dataset={dataset}
            period={view.period}
            node={view.node}
            hrefFor={hrefFor}
            flags={flags}
          />
        </>
      )}
      {mode === "analyst" ? (
        <FactTable
          dataset={dataset}
          node={view.node}
          period={view.period}
          hrefAt={(marketId, productId, period) =>
            selectionHref({ marketId, productId, period }, current)
          }
        />
      ) : null}
    </div>
  );
}
