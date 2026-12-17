import { InPlaceLink } from "@/components/ui/in-place-link";
import { StatusPill } from "@/components/ui/status-pill";
import { ROW_HOVER, TIGHT_CELL, TIGHT_HEAD } from "@/components/ui/table-cell";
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
      <p id={`${id}-scores`} className="px-2 py-1 text-small text-muted">
        Scores from 0 (lowest) to 100 (highest) of all {model.peerCount}{" "}
        {nameHeading.toLowerCase()}s are in brackets.
      </p>
      <table
        aria-describedby={`${id}-scores`}
        id={id}
        aria-label={label}
        className="w-full text-caption sm:text-body [&_td]:max-sm:px-0.5 [&_th]:max-sm:px-0.5 [&_th:first-child]:max-sm:pl-1 [&_td:last-child]:max-sm:pr-1 [&_th:last-child]:max-sm:pr-1"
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
          </tr>
        </thead>
        <tbody>
          {model.series.map((row) => (
            <tr
              key={row.id}
              className={`border-b border-line last:border-b-0 ${ROW_HOVER}`}
            >
              <th
                scope="row"
                className={`${TIGHT_CELL} text-left font-normal text-ink`}
              >
                <InPlaceLink href={hrefFor(row.node)} className={TEXT_LINK}>
                  {row.name}
                </InPlaceLink>
                {row.status ? (
                  <span className="block whitespace-nowrap">
                    {/* Plain text on phones, so it stays on one line. */}
                    <StatusPill
                      status={row.status}
                      className="max-sm:gap-0.5 max-sm:bg-transparent max-sm:px-0 max-sm:text-caption"
                    />
                  </span>
                ) : null}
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
                        <span className="block text-muted">
                          ({value.score})
                        </span>
                      </>
                    ) : (
                      <span className="sr-only">No data</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
