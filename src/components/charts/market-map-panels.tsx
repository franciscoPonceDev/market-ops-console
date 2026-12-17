"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { AlertFlag } from "@/components/alerts/alert-flag";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { presentationFor } from "@/components/ui/status-pill";
import type { Region } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { fillClass } from "./map-colours";
import {
  buildPanel,
  frameOf,
  westToEast,
  type Panel,
  type Rect,
} from "./map-geometry";
import { HatchPattern, useHatchId } from "./map-hatch";
import type { MapModel, MapRow } from "./map-model";
import {
  aspectOf,
  INSET_SIZE,
  PANELS_WITH_INSET,
  WORLD_SIZE,
} from "./map-sizes";

export type MarketMapPanelsProps = {
  model: MapModel;
  /** The region shown enlarged beside the world; none in a region view. */
  insetRegion: Region | undefined;
  productId: string | undefined;
  hrefFor: (node: Node) => string;
  activeId: string | null;
  onActive: (id: string | null) => void;
};

// Panels depend on which markets are shown, not on their figures, so hovering or changing the KPI reuses them.
const panels = new Map<string, Panel>();
function panelFor(rows: MapRow[], size: { width: number; height: number }) {
  const key = `${size.width}x${size.height} ${rows.map((row) => row.id).join()}`;
  let panel = panels.get(key);
  if (!panel) {
    panel = buildPanel(rows, size);
    panels.set(key, panel);
  }
  return panel;
}

const HINT =
  "Left and right arrow keys move to the next market, west to east. Enter opens the market.";

type Nav = {
  rowsById: Map<string, MapRow>;
  scale: MapModel["scale"];
  hrefFor: (node: Node) => string;
  productId: string | undefined;
  activeId: string | null;
  onActive: (id: string) => void;
  onLeave: () => void;
  tabStop: string | undefined;
  hintId: string;
  register: (id: string, element: HTMLAnchorElement | null) => void;
  onFocusChip: (id: string) => void;
  onBlurChip: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

function StatusIcon({ status }: { status: string }) {
  const { Icon, mark } = presentationFor(status);
  return <Icon aria-hidden="true" className={`size-4 shrink-0 ${mark}`} />;
}

function MapPanel({
  title,
  panel,
  labelled,
  frame,
  roomy = false,
  nav,
}: {
  title: string;
  panel: Panel;
  /** Markets that get a chip here; the others are shapes only. */
  labelled: Set<string>;
  frame: Rect | null;
  /** Its markets sit far enough apart to show their figures at any width. */
  roomy?: boolean;
  nav: Nav;
}) {
  const hatch = useHatchId();
  const active = panel.markets.find((market) => market.id === nav.activeId);
  return (
    // Isolated, so the labels stay under the sticky header.
    <div className="@container relative isolate">
      <svg
        data-panel
        aria-hidden="true"
        viewBox={`0 0 ${panel.width} ${panel.height}`}
        className="block h-auto w-full"
      >
        <defs>
          <HatchPattern id={hatch} />
        </defs>
        {/* Not sunken, which is the same grey as the middle of the diverging colours. */}
        <path d={panel.land} className="fill-canvas" />
        {panel.markets.map((market) => {
          const row = nav.rowsById.get(market.id);
          if (!row) return null;
          return (
            <InPlaceLink
              key={market.id}
              href={nav.hrefFor({
                marketId: market.id,
                productId: nav.productId,
              })}
              tabIndex={-1}
              // A press would leave focus on a link nobody can see; the click still works.
              onMouseDown={(event) => event.preventDefault()}
              className="outline-none"
              onMouseEnter={() => nav.onActive(market.id)}
              onMouseLeave={nav.onLeave}
            >
              <path
                data-market={market.id}
                data-step={row.step ?? "none"}
                d={market.d}
                fill={row.step === null ? `url(#${hatch})` : undefined}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                className={`stroke-data-outline transition-colors duration-(--motion-base) ${row.step === null ? "" : fillClass(nav.scale.ramp, row.step)}`}
              />
            </InPlaceLink>
          );
        })}
        {frame ? (
          <rect
            data-frame
            {...frame}
            fill="none"
            strokeWidth={1}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
            className="stroke-ink"
          />
        ) : null}
        {active ? (
          <path
            data-active
            d={active.d}
            fill="none"
            strokeWidth={3}
            vectorEffect="non-scaling-stroke"
            className="pointer-events-none stroke-ink"
          />
        ) : null}
      </svg>
      <ul
        aria-label={title}
        aria-describedby={nav.hintId}
        className="pointer-events-none absolute inset-0 z-10"
      >
        {panel.markets
          .filter((market) => labelled.has(market.id))
          .map((market) => {
            const row = nav.rowsById.get(market.id);
            if (!row) return null;
            const style: CSSProperties = {
              left: `${market.x}%`,
              top: `${market.y}%`,
            };
            return (
              <li
                key={market.id}
                style={style}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              >
                <InPlaceLink
                  href={nav.hrefFor({
                    marketId: market.id,
                    productId: nav.productId,
                  })}
                  aria-label={row.name}
                  // Screen readers often skip a list's description, so the label Tab reaches has it too.
                  aria-describedby={
                    market.id === nav.tabStop ? nav.hintId : undefined
                  }
                  data-market={market.id}
                  data-step={row.step ?? "none"}
                  tabIndex={market.id === nav.tabStop ? 0 : -1}
                  ref={(element) => nav.register(market.id, element)}
                  onFocus={() => nav.onFocusChip(market.id)}
                  onBlur={nav.onBlurChip}
                  onKeyDown={nav.onKeyDown}
                  onMouseEnter={() => nav.onActive(market.id)}
                  onMouseLeave={nav.onLeave}
                  // The focus ring goes inside: on a dark country it would disappear.
                  className="inline-flex min-h-6 min-w-6 focus-visible:-outline-offset-2 items-center justify-center gap-1 rounded-mark border border-line bg-surface px-1 text-caption font-medium whitespace-nowrap text-ink transition-colors hover:border-ink"
                >
                  {row.alert ? <AlertFlag severity={row.alert} /> : null}
                  {row.status ? <StatusIcon status={row.status} /> : null}
                  {/* Narrow panels keep the icon, or a dot where there is no status. */}
                  {row.status || roomy ? null : (
                    <span
                      aria-hidden="true"
                      className="hidden size-2 rounded-full bg-ink @max-[30rem]:block"
                    />
                  )}
                  <span className={roomy ? undefined : "@max-[30rem]:hidden"}>
                    {row.text}
                  </span>
                </InPlaceLink>
              </li>
            );
          })}
      </ul>
    </div>
  );
}

/** The map itself: shapes for the pointer, links for everyone. Loaded on its own, since it carries d3 and the atlas. */
export default function MarketMapPanels({
  model,
  insetRegion,
  productId,
  hrefFor,
  activeId,
  onActive,
}: MarketMapPanelsProps) {
  const hintId = useId();
  const links = useRef(new Map<string, HTMLAnchorElement>());
  // Where the arrow keys have moved to; the westernmost market when focus is elsewhere.
  const [cursor, setCursor] = useState<string | null>(null);

  const { rows, scale } = model;
  const inset = rows.filter((row) => row.regionId === insetRegion?.id);
  const hasInset = inset.length > 0;
  const worldLabelled = rows.filter((row) => !hasInset || !inset.includes(row));
  const order = westToEast([...worldLabelled, ...inset]);
  const tabStop = cursor && order.includes(cursor) ? cursor : order[0];

  // A link removed by a view change sends no blur or mouseleave, so its market would stay marked. Keep only one that still has focus.
  const shown = rows.map((row) => row.id).join();
  useEffect(() => {
    const focused = [...links.current].find(
      ([, element]) => element === document.activeElement,
    );
    const id = focused?.[0] ?? null;
    setCursor(id);
    onActive(id);
  }, [shown, onActive]);

  function onKeyDown(event: KeyboardEvent) {
    // Alt+Left is the browser's Back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const id = event.currentTarget.getAttribute("data-market") ?? "";
    const index = order.indexOf(id);
    const to = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: order.length - 1,
    }[event.key];
    if (to === undefined || index < 0) return;
    event.preventDefault();
    const target = order[to];
    if (target) links.current.get(target)?.focus();
  }

  const nav: Nav = {
    rowsById: new Map(rows.map((row) => [row.id, row])),
    scale,
    hrefFor,
    productId,
    activeId,
    onActive,
    // Back to the market in focus, if there is one.
    onLeave: () => onActive(cursor),
    tabStop,
    hintId,
    register: (id, element) => {
      if (element) links.current.set(id, element);
      else links.current.delete(id);
    },
    onFocusChip: (id) => {
      setCursor(id);
      onActive(id);
    },
    onBlurChip: () => {
      setCursor(null);
      onActive(null);
    },
    onKeyDown,
  };

  const world = panelFor(rows, WORLD_SIZE);
  const insetPanel = hasInset ? panelFor(inset, INSET_SIZE) : null;
  return (
    <div className="@container flex flex-col gap-2">
      <p id={hintId} hidden>
        {HINT}
      </p>
      <div className={hasInset ? PANELS_WITH_INSET : undefined}>
        <MapPanelWithTitle
          title={hasInset ? "World" : "Markets"}
          visibleTitle={hasInset}
          panel={world}
          labelled={new Set(worldLabelled.map((row) => row.id))}
          frame={
            hasInset
              ? frameOf(
                  world,
                  inset.map((row) => row.id),
                )
              : null
          }
          nav={nav}
        />
        {insetPanel && insetRegion ? (
          <MapPanelWithTitle
            title={`${insetRegion.name}, enlarged`}
            visibleTitle
            panel={insetPanel}
            labelled={new Set(inset.map((row) => row.id))}
            frame={null}
            roomy
            nav={nav}
          />
        ) : null}
      </div>
    </div>
  );
}

function MapPanelWithTitle({
  visibleTitle,
  ...props
}: ComponentProps<typeof MapPanel> & { visibleTitle: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      {visibleTitle ? (
        <p className="text-small text-muted">{props.title}</p>
      ) : null}
      <div style={aspectOf(props.panel)}>
        <MapPanel {...props} />
      </div>
    </div>
  );
}
