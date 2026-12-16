import { ChevronRight } from "lucide-react";
import { InPlaceLink } from "@/components/ui/in-place-link";
import { TEXT_LINK } from "@/components/ui/text-link";

export type BreadcrumbItem = { label: string; href?: string };

export function DrillBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-body">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-1">
              {isLast || item.href === undefined ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="font-medium text-ink"
                >
                  {item.label}
                </span>
              ) : (
                <InPlaceLink href={item.href} className={TEXT_LINK}>
                  {item.label}
                </InPlaceLink>
              )}
              {isLast ? null : (
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 text-muted"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
