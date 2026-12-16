import { geoArea, geoCentroid, geoEqualEarth, geoPath } from "d3-geo";
import type { Feature, Geometry, Polygon, Position } from "geojson";
import { feature } from "topojson-client";
import atlas from "world-atlas/countries-110m.json";

/** The atlas has numeric ISO ids only. */
const ISO_NUMERIC: Record<string, string> = {
  USA: "840",
  CAN: "124",
  DEU: "276",
  GBR: "826",
  FRA: "250",
  ITA: "380",
  ESP: "724",
  JPN: "392",
  CHN: "156",
  IND: "356",
  AUS: "036",
  BRA: "076",
  MEX: "484",
};

/**
 * Where a centroid would put two chips on top of each other, the label is
 * nudged, by percentage points of the panel. Found by measuring the world panel from a
 * phone to a wide screen: Canada, the US and Mexico stack closely, as do China
 * and India, and Japan sits right beside China.
 */
const LABEL_NUDGE: Record<string, { x: number; y: number }> = {
  JPN: { x: 5, y: 5 },
  CAN: { x: 0, y: -6 },
  MEX: { x: 0, y: 5 },
  IND: { x: 0, y: 6 },
};

/** Room around the framed shapes for labels, as a share of the panel. */
const PAD_X = 0.06;
const PAD_Y = 0.1;
/** Room around a frame, as a share of the panel width. */
const FRAME_PAD = 0.02;

export type MapMarket = { id: string; iso3: string };
export type Rect = { x: number; y: number; width: number; height: number };
export type PanelMarket = {
  id: string;
  /** The whole country, every polygon. */
  d: string;
  /** Label anchor, as a percentage of the panel. */
  x: number;
  y: number;
  /** Where the largest polygon sits, in panel units. */
  box: Rect;
};
export type Panel = {
  width: number;
  height: number;
  land: string;
  markets: PanelMarket[];
};

const countries = feature(atlas, atlas.objects.countries).features;
const land = feature(atlas, atlas.objects.land);

type Shape = {
  country: (typeof countries)[number];
  /** The biggest polygon: French Guiana and Alaska shouldn't decide the framing or the label. */
  largest: Feature<Polygon>;
  longitude: number;
};

function polygonsOf(geometry: Geometry): Position[][][] {
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

const marketIds = new Set(Object.values(ISO_NUMERIC));
const shapes = new Map<string, Shape>();
for (const country of countries) {
  if (!marketIds.has(String(country.id))) continue;
  let largest: Feature<Polygon> | undefined;
  let largestArea = -1;
  for (const coordinates of polygonsOf(country.geometry)) {
    const polygon: Feature<Polygon> = {
      type: "Feature",
      properties: {},
      geometry: { type: "Polygon", coordinates },
    };
    const area = geoArea(polygon);
    if (area > largestArea) {
      largestArea = area;
      largest = polygon;
    }
  }
  if (largest) {
    shapes.set(String(country.id), {
      country,
      largest,
      longitude: geoCentroid(largest)[0],
    });
  }
}

/** A market the atlas doesn't know has no shape and is left out. */
function shapeOf(iso3: string): Shape | undefined {
  const numeric = ISO_NUMERIC[iso3];
  return numeric ? shapes.get(numeric) : undefined;
}

function located(markets: MapMarket[]) {
  return markets.flatMap((market) => {
    const shape = shapeOf(market.iso3);
    return shape ? [{ id: market.id, iso3: market.iso3, shape }] : [];
  });
}

/** Market ids from west to east, by where each one's largest polygon sits. Not tied to any panel. */
export function westToEast(markets: MapMarket[]): string[] {
  return located(markets)
    .sort(
      (a, b) =>
        a.shape.longitude - b.shape.longitude || a.id.localeCompare(b.id),
    )
    .map((market) => market.id);
}

/** One panel: Equal Earth turned to the markets' middle and fitted to their largest polygons, so each region fills its own panel. */
export function buildPanel(
  markets: MapMarket[],
  { width, height }: { width: number; height: number },
): Panel {
  const found = located(markets);
  if (found.length === 0) return { width, height, land: "", markets: [] };

  const longitudes = found.map(({ shape }) => shape.longitude);
  const middle = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
  const projection = geoEqualEarth()
    .rotate([-middle, 0])
    .fitExtent(
      [
        [width * PAD_X, height * PAD_Y],
        [width * (1 - PAD_X), height * (1 - PAD_Y)],
      ],
      {
        type: "FeatureCollection",
        features: found.map(({ shape }) => shape.largest),
      },
    )
    .clipExtent([
      [0, 0],
      [width, height],
    ]);
  const path = geoPath(projection).digits(1);

  return {
    width,
    height,
    land: path(land) ?? "",
    markets: found.flatMap(({ id, iso3, shape }) => {
      const nudge = LABEL_NUDGE[iso3];
      const d = path(shape.country);
      const [x, y] = path.centroid(shape.largest);
      const [[x0, y0], [x1, y1]] = path.bounds(shape.largest);
      if (!d) return [];
      return [
        {
          id,
          d,
          x: (x / width) * 100 + (nudge?.x ?? 0),
          y: (y / height) * 100 + (nudge?.y ?? 0),
          box: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
        },
      ];
    }),
  };
}

/** A rectangle around some markets, in panel units, to mark them (Europe) on the world panel. Null if the panel has none of them. */
export function frameOf(panel: Panel, ids: string[]): Rect | null {
  const boxes = panel.markets
    .filter((market) => ids.includes(market.id))
    .map((market) => market.box);
  if (boxes.length === 0) return null;
  const pad = panel.width * FRAME_PAD;
  const left = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const top = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const right = Math.min(
    panel.width,
    Math.max(...boxes.map((b) => b.x + b.width)) + pad,
  );
  const bottom = Math.min(
    panel.height,
    Math.max(...boxes.map((b) => b.y + b.height)) + pad,
  );
  return { x: left, y: top, width: right - left, height: bottom - top };
}
