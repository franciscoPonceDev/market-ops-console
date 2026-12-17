import { AlertFlag } from "@/components/alerts/alert-flag";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { ROW_HOVER, TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import type { Node } from "@/lib/selectors";
import type { MapRow } from "./map-model";

/** The map's figures as a table: every market in view, whatever the colours say. */
export function MarketMapTable({
  label,
  kpiLabel,
  rows,
  regionNames,
  productId,
  showStatus,
  hrefFor,
  id,
}: {
  label: string;
  kpiLabel: string;
  rows: MapRow[];
  regionNames: Record<string, string>;
  productId: string | undefined;
  showStatus: boolean;
  hrefFor: (node: Node) => string;
  id: string;
}) {
  return (
    <table
      id={id}
      aria-label={label}
      className="w-full text-small sm:text-body"
    >
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className={`${TIGHT_HEAD} text-left`}>
            Market
          </th>
          <th scope="col" className={`${TIGHT_HEAD} text-left`}>
            Region
          </th>
          <th scope="col" className={`${TIGHT_HEAD} text-right`}>
            {kpiLabel}
          </th>
          {showStatus ? (
            <th scope="col" className={`${TIGHT_HEAD} text-left`}>
              Status
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.id}
            className={`border-b border-line last:border-b-0 ${ROW_HOVER}`}
          >
            <th
              scope="row"
              className={`${TIGHT_CELL} text-left font-normal text-ink`}
            >
              <InPlaceLink
                href={hrefFor({ marketId: row.id, productId })}
                className={TEXT_LINK}
              >
                {row.market}
              </InPlaceLink>
              {row.alert ? (
                <AlertFlag severity={row.alert} className="ml-1" />
              ) : null}
            </th>
            <td className={`${TIGHT_CELL} text-ink`}>
              {regionNames[row.regionId] ?? ""}
            </td>
            <td className={`${TIGHT_CELL} text-right text-ink`}>
              {row.value === null ? (
                <>
                  <span aria-hidden="true">{row.text}</span>
                  <span className="sr-only">No data</span>
                </>
              ) : (
                row.text
              )}
            </td>
            {showStatus ? (
              <td className={`${TIGHT_CELL} text-ink`}>
                {row.status ? <StatusPill status={row.status} /> : null}
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
