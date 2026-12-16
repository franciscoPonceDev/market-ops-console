import Link from "next/link";
import { ChevronRight } from "lucide-react";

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
                <Link
                  href={item.href}
                  className="rounded-control text-accent underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {item.label}
                </Link>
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
