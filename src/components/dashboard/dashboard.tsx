"use client";

import { createSerializer } from "nuqs";
import { useEffect, useRef } from "react";
import { MarketsOverview } from "@/components/markets/markets-overview";
import { ProductsTable } from "@/components/markets/products-table";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { formatPeriod } from "@/lib/format";
import { nodeName, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { searchParams } from "@/lib/search-params";
import { selectionHref } from "@/lib/selection";
import type { Node } from "@/lib/selectors";
import { useViewParams } from "@/lib/use-view-params";
import { VIEW_HEADING_ID } from "@/lib/view-heading";
import { breadcrumbItems } from "./breadcrumb-items";
import { HealthHeader } from "./health-header";
import { StatusNote } from "./status-note";

const serializeDisplay = createSerializer({
  mode: searchParams.mode,
  kpi: searchParams.kpi,
});

/** Focus is lost when its element left the page, or sits entirely off-screen. */
function focusLost(): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return true;
  const { top, bottom, left, right } = active.getBoundingClientRect();
  return (
    bottom < 0 ||
    top > window.innerHeight ||
    right < 0 ||
    left > window.innerWidth
  );
}

/** Everything below the header that follows the URL. */
export function Dashboard({ dataset }: { dataset: Dataset }) {
  const [{ region, market, product, period, mode, kpi }] = useViewParams();
  const view = resolveView(dataset, { region, market, product, period });
  // Links carry the period always, and a mode or kpi only when it isn't the default.
  const display = serializeDisplay({ mode, kpi });
  const hrefFor = (node: Node) =>
    selectionHref({ ...node, period: view.period }, display);
  const { marketId, productId } = view.node;
  const title = `${nodeName(dataset, view.node)}, ${formatPeriod(view.period)}`;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const shownView = useRef<string | null>(null);
  const viewKey = JSON.stringify([view.node, view.period]);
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
    <div className="flex flex-col gap-4">
      <h2
        ref={headingRef}
        id={VIEW_HEADING_ID}
        tabIndex={-1}
        className="text-title font-semibold text-ink lg:scroll-mt-(--header-h)"
      >
        {title}
      </h2>
      <p ref={statusRef} role="status" className="sr-only" />
      {view.ignored.length > 0 ? (
        <p className="text-body text-muted">
          Ignored from this link:{" "}
          {view.ignored
            .map(({ param, value }) => `${param} “${value}”`)
            .join(", ")}
          .
        </p>
      ) : null}
      <DrillBreadcrumb items={breadcrumbItems(dataset, view.node, hrefFor)} />
      <HealthHeader
        dataset={dataset}
        node={view.node}
        period={view.period}
        mode={mode}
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
        </>
      ) : (
        <MarketsOverview
          dataset={dataset}
          period={view.period}
          node={view.node}
          hrefFor={hrefFor}
        />
      )}
    </div>
  );
}
