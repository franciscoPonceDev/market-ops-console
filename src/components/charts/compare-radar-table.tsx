import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
import { TEXT_LINK } from "@/components/ui/text-link";
import type { Node } from "@/lib/selectors";
import type { RadarModel } from "./radar-model";

/** The radar's figures: real values, with the 0 to 100 score it plots. */
export function CompareRadarTable({
  id,
  label,
  nameHeading,
  model,
  hrefFor,
}: {
  id: string;
  label: string;
  nameHeading: string;
  model: RadarModel;
  hrefFor: (node: Node) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        id={id}
        aria-label={label}
        className="w-full text-small sm:text-body"
      >
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={`${TIGHT_HEAD} text-left`}>
              {nameHeading}
            </th>
            {model.axes.map((axis) => (
              <th
                key={axis.key}
                scope="col"
                className={`${TIGHT_HEAD} text-right`}
              >
                {axis.label}
              </th>
            ))}
            {model.showStatus ? (
              <th scope="col" className={`${TIGHT_HEAD} text-left`}>
                Status
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {model.series.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-b-0">
              <th
                scope="row"
                className={`${TIGHT_CELL} text-left font-normal text-ink`}
              >
                <InPlaceLink href={hrefFor(row.node)} className={TEXT_LINK}>
                  {row.name}
                </InPlaceLink>
              </th>
              {model.axes.map((axis) => {
                const value = row.values[axis.key];
                return (
                  <td
                    key={axis.key}
                    className={`${TIGHT_CELL} text-right text-ink`}
                  >
                    {value ? (
                      <>
                        {value.text}{" "}
                        <span className="text-muted">({value.score})</span>
                      </>
                    ) : null}
                  </td>
                );
              })}
              {model.showStatus ? (
                <td className={`${TIGHT_CELL} text-ink`}>
                  {row.status ? <StatusPill status={row.status} /> : null}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
