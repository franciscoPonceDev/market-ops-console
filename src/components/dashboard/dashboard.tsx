"use client";

import dynamic from "next/dynamic";
import { createSerializer } from "nuqs";
import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { AlertFlag } from "@/components/alerts/alert-flag";
import { AlertPanel } from "@/components/alerts/alert-panel";
import { ErrorBoundary, ErrorResetKey } from "@/components/ui/error-boundary";
import { QueryProvider } from "@/components/query-provider";
import { useAlertFlags } from "@/components/alerts/use-alert-rules";
import { CompareRadar } from "@/components/charts/compare-radar";
import { HeatMap } from "@/components/charts/heat-map";
import { MarketMap } from "@/components/charts/market-map";
import { LiveControls } from "@/components/live/live-controls";
import { useKeepFocus } from "@/components/live/use-keep-focus";
import { LatestLiveProvider, useLive } from "@/components/live/use-live";
import { MarketsOverview } from "@/components/markets/markets-overview";
import { ProductsTable } from "@/components/markets/products-table";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { formatPeriod } from "@/lib/format";
import { AtClickProvider, LatestParamsProvider } from "@/lib/latest-params";
import { nodeName, resolveCompare, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { searchParams } from "@/lib/search-params";
import { selectionHref } from "@/lib/selection";
import type { Node } from "@/lib/selectors";
import { useStableCallback } from "@/lib/use-stable-callback";
import {
  loadViewParams,
  useRawDisplayParams,
  useViewParams,
} from "@/lib/use-view-params";
import { documentTitle, focusLost, VIEW_HEADING_ID } from "@/lib/view-heading";
import { breadcrumbItems } from "./breadcrumb-items";
import { SectionsSkeleton } from "./dashboard-skeleton";
import { HealthHeader } from "./health-header";
import { StatusNote } from "./status-note";
import { TopRisks } from "./top-risks";

// The table and its libraries load only for analysts. The placeholder holds its height.
const FactTable = dynamic(
  () =>
    import("@/components/analyst/fact-table").then(
      (module) => module.FactTable,
    ),
  {
    loading: () => (
      <div className="flex h-96 items-center justify-center rounded-card bg-sunken text-body text-muted">
        Loading figures…
      </div>
    ),
  },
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
    <QueryProvider>
      <DashboardFromUrl published={dataset} />
    </QueryProvider>
  );
}

type SetParams = ReturnType<typeof useViewParams>[1];

/**
 * Redrawing the whole dashboard takes long enough on a phone to feel stuck. So what the reader just chose, in the URL or the live bar, shows at once in the controls, and the dashboard follows in a redraw the next click can interrupt.
 */
function DashboardFromUrl({ published }: { published: Dataset }) {
  const live = useLive(published);
  const [params, setParams] = useViewParams();
  const { mode, kpi, heat } = useRawDisplayParams();
  const raw = useMemo(() => ({ mode, kpi, heat }), [mode, kpi, heat]);
  const set = useStableCallback((...args: Parameters<SetParams>) =>
    setParams(...args),
  );
  // One value, so the view never mixes old and new.
  const { dataset } = live;
  const tintKey = live.state === "off" ? undefined : live.tick;
  const shown = useDeferredValue(
    useMemo(
      () => ({ dataset, params, raw, tintKey }),
      [dataset, params, raw, tintKey],
    ),
  );
  const periodAtClick = useStableCallback((drawn: string) =>
    params.period !== shown.params.period
      ? (params.period ?? dataset.meta.latestPeriod)
      : drawn,
  );
  const hrefAtClick = useStableCallback((drawn: string, ownPeriod = false) => {
    if (params === shown.params) return drawn;
    const to = loadViewParams(drawn);
    const period = to.period ?? "";
    return selectionHref(
      {
        regionId: to.region ?? undefined,
        marketId: to.market ?? undefined,
        productId: to.product ?? undefined,
        period: ownPeriod ? period : periodAtClick(period),
      },
      serialize(params),
    );
  });
  const atClick = useMemo(
    () => ({ href: hrefAtClick, period: periodAtClick }),
    [hrefAtClick, periodAtClick],
  );
  return (
    <AtClickProvider value={atClick}>
      <LatestParamsProvider value={params}>
        <LatestLiveProvider value={live}>
          <DashboardView {...shown} published={published} setParams={set} />
        </LatestLiveProvider>
      </LatestParamsProvider>
    </AtClickProvider>
  );
}

/** The first draw stops at the alerts, so the title and figures don't wait for the sections below. On its own, so that when they follow, only they are drawn. */
function AfterFirstDraw({ children }: { children: ReactNode }) {
  return useDeferredValue(true, false) ? (
    children
  ) : (
    <div className="@container">
      <SectionsSkeleton />
    </div>
  );
}

const DashboardView = memo(function DashboardView({
  dataset,
  published,
  params: { region, market, product, period, mode, kpi, heat, compare },
  raw,
  tintKey,
  setParams,
}: {
  dataset: Dataset;
  published: Dataset;
  params: ReturnType<typeof useViewParams>[0];
  raw: ReturnType<typeof useRawDisplayParams>;
  tintKey: number | undefined;
  setParams: SetParams;
}) {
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
  const compared = resolveCompare(dataset, view.node, compare);
  const ignored = [...view.ignored, ...compared.ignored];
  const radar = (
    <ErrorBoundary title="Compare">
      <CompareRadar
        dataset={dataset}
        node={view.node}
        period={view.period}
        compare={compared}
        hrefFor={hrefFor}
        onCompare={(ids) => void setParams({ compare: ids })}
      />
    </ErrorBoundary>
  );
  const title = `${nodeName(dataset, view.node)}, ${formatPeriod(view.period)}`;

  // Set here and not with a <title>, which would sit beside Next's own in the head.
  const tabTitle = documentTitle(title, !region && !market && !product);
  useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);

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
    <ErrorResetKey value={`${current}|${view.period}`}>
      <div ref={rootRef} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <DrillBreadcrumb
            items={breadcrumbItems(dataset, view.node, hrefFor)}
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2
              ref={headingRef}
              id={VIEW_HEADING_ID}
              tabIndex={-1}
              className="mr-auto text-view font-semibold text-ink lg:scroll-mt-(--header-h)"
            >
              {title}
            </h2>
            <p ref={statusRef} role="status" className="sr-only" />
            <LiveControls published={published} node={view.node} />
          </div>
        </div>
        {ignored.length > 0 ? (
          <p className="text-body text-muted">
            Ignored from this link:{" "}
            {ignored
              .map(({ param, value }) => `${param} “${value}”`)
              .join(", ")}
            .
          </p>
        ) : null}
        {flag ? (
          <p className="flex items-center gap-2 text-body text-ink">
            <AlertFlag severity={flag} />
            Breaches an alert rule.
          </p>
        ) : null}
        <HealthHeader
          dataset={dataset}
          node={view.node}
          period={view.period}
          mode={mode}
          hrefFor={hrefFor}
          onSelectPeriod={(next) => void setParams({ period: next })}
          tintKey={tintKey}
          risks={
            mode === "executive" && !marketId ? (
              <ErrorBoundary title="Top risks">
                <TopRisks
                  dataset={dataset}
                  node={view.node}
                  period={view.period}
                  hrefFor={hrefFor}
                />
              </ErrorBoundary>
            ) : undefined
          }
        />
        <ErrorBoundary title="Alerts">
          <AlertPanel
            dataset={dataset}
            node={view.node}
            period={view.period}
            hrefFor={hrefFor}
          />
        </ErrorBoundary>
        {marketId ? (
          <>
            <StatusNote
              dataset={dataset}
              period={view.period}
              productId={productId}
            />
            <ErrorBoundary title="Products">
              <ProductsTable
                dataset={dataset}
                marketId={marketId}
                period={view.period}
                selectedProductId={productId}
                hrefFor={hrefFor}
              />
            </ErrorBoundary>
            {radar}
          </>
        ) : (
          <AfterFirstDraw>
            <ErrorBoundary title="Markets map">
              <MarketMap
                dataset={dataset}
                node={view.node}
                period={view.period}
                kpi={kpi}
                flags={flags}
                hrefFor={hrefFor}
                onSelectKpi={(next) => void setParams({ kpi: next })}
              />
            </ErrorBoundary>
            <ErrorBoundary title="Heat map">
              <HeatMap
                dataset={dataset}
                node={view.node}
                period={view.period}
                metric={heat}
                hrefAt={hrefAt}
                onSelectMetric={(next) => void setParams({ heat: next })}
              />
            </ErrorBoundary>
            {radar}
            <ErrorBoundary title="Regions">
              <MarketsOverview
                dataset={dataset}
                period={view.period}
                node={view.node}
                hrefFor={hrefFor}
                flags={flags}
              />
            </ErrorBoundary>
          </AfterFirstDraw>
        )}
        {mode === "analyst" ? (
          <ErrorBoundary title="Figures by month">
            <FactTable
              dataset={dataset}
              node={view.node}
              period={view.period}
              hrefAt={(marketId, productId, period) =>
                selectionHref({ marketId, productId, period }, current)
              }
            />
          </ErrorBoundary>
        ) : null}
      </div>
    </ErrorResetKey>
  );
});
