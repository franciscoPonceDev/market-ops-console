import { Card } from "@/components/ui/card";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { TEXT_LINK } from "@/components/ui/text-link";
import { formatChange, formatCurrency, formatPercent } from "@/lib/format";
import { nodeName } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { totals, type Node } from "@/lib/selectors";

// Five columns need tighter cells than TABLE_HEAD and TABLE_CELL to fit at 320px.
const HEAD =
  "px-1 py-1 text-small font-medium text-muted first:pl-2 last:pr-2 sm:px-2 sm:first:pl-3 sm:last:pr-3";
const CELL = "h-8 px-1 first:pl-2 last:pr-2 sm:px-2 sm:first:pl-3 sm:last:pr-3";

/** One market's products for the selected month. Revenue is in whole dollars, as millions would hide small products. The selected product is marked in text, not only by style. */
export function ProductsTable({
  dataset,
  marketId,
  period,
  selectedProductId,
  hrefFor,
}: {
  dataset: Dataset;
  marketId: string;
  period: string;
  selectedProductId?: string;
  hrefFor: (node: Node) => string;
}) {
  const titleId = `products-${marketId}`;
  return (
    <Card
      title={`Products in ${nodeName(dataset, { marketId })}`}
      titleId={titleId}
      level={3}
    >
      {/* At 320px a seven-figure revenue doesn't fit, so the table scrolls here instead of the page. */}
      <div className="overflow-x-auto">
        <table
          aria-labelledby={titleId}
          className="mt-1 w-full text-small sm:text-body"
        >
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className={`${HEAD} text-left`}>
                Product
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Revenue
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                MoM
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                YoY
              </th>
              <th scope="col" className={`${HEAD} text-right`}>
                Vs forecast
              </th>
            </tr>
          </thead>
          <tbody>
            {dataset.products.map((product) => {
              const at = totals(
                dataset,
                { marketId, productId: product.id },
                period,
              );
              const current = product.id === selectedProductId;
              return (
                <tr
                  key={product.id}
                  aria-current={current ? "true" : undefined}
                  className="border-b border-line last:border-b-0"
                >
                  <th
                    scope="row"
                    className={`${CELL} text-left font-normal text-ink`}
                  >
                    {current ? (
                      <>
                        <span className="font-medium">{product.name}</span>{" "}
                        <span className="text-muted">(Current)</span>
                      </>
                    ) : (
                      <InPlaceLink
                        href={hrefFor({ marketId, productId: product.id })}
                        className={TEXT_LINK}
                      >
                        {product.name}
                      </InPlaceLink>
                    )}
                  </th>
                  <td className={`${CELL} text-right text-ink`}>
                    {at ? formatCurrency(at.actual) : "–"}
                  </td>
                  <td className={`${CELL} text-right text-ink`}>
                    {formatChange(at?.momPct ?? null)}
                  </td>
                  <td className={`${CELL} text-right text-ink`}>
                    {formatChange(at?.yoyPct ?? null)}
                  </td>
                  <td className={`${CELL} text-right text-ink`}>
                    {at?.attainmentPct == null
                      ? "–"
                      : formatPercent(at.attainmentPct)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
