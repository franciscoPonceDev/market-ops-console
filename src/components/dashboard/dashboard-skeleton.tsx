const BLOCK = "rounded-control bg-sunken motion-safe:animate-pulse";
const CARD = `${BLOCK} rounded-card`;

/** The map and everything below it, for the moment between the top of the dashboard and the rest. Needs a `@container` above it. */
export function SectionsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {/* The map. */}
      <div className={`${CARD} h-220 @min-[40rem]:h-156`} />
      {/* The heat map. */}
      <div className={`${CARD} h-180 @min-[40rem]:h-160.5`} />
      {/* The comparison. */}
      <div className={`${CARD} h-203.5 @min-[40rem]:h-130.5`} />
      {/* The line above the region cards, then the cards. */}
      <div className={`${BLOCK} h-5 w-72 max-w-full`} />
      <div className="grid gap-4 @min-[52rem]:grid-cols-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={`${CARD} h-43.5 @min-[52rem]:h-54.5`} />
        ))}
      </div>
    </div>
  );
}

/**
 * Stands in for the dashboard until the URL is readable, and matches the default Executive view in order and height, so nothing jumps when the content arrives.
 * Heights were measured on the real blocks: the first class is a narrow container (390px page), the `@min` one a wide container (1440px page).
 */
export function DashboardSkeleton() {
  return (
    <div className="@container flex flex-col gap-4">
      <p className="sr-only">Loading the dashboard</p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        {/* Breadcrumb, then the title with its Go live button. */}
        <div className="flex h-15 flex-col justify-between">
          <div className={`${BLOCK} h-5 w-24`} />
          <div className="flex items-center justify-between gap-4">
            <div className={`${BLOCK} h-8 w-72 max-w-full`} />
            <div className={`${BLOCK} h-8 w-20 shrink-0`} />
          </div>
        </div>
        {/* The key figures. */}
        <div className={`${CARD} h-51 @min-[36rem]:h-28.5`} />
        {/* Top risks. */}
        <div className={`${CARD} h-116 @min-[40rem]:h-81`} />
        {/* The revenue chart. */}
        <div className={`${CARD} h-122.5 @min-[40rem]:h-107.5`} />
        {/* Biggest risers and fallers. */}
        <div className={`${CARD} h-65.5 @min-[40rem]:h-44`} />
        {/* Alerts. */}
        <div className={`${CARD} h-30.5 @min-[40rem]:h-31.5`} />
        <SectionsSkeleton />
      </div>
    </div>
  );
}
