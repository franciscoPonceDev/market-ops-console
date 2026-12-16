const BLOCK = "rounded-control bg-sunken motion-safe:animate-pulse";

/** Stands in for the dashboard until the URL is readable; same rough layout as the real content. */
export function DashboardSkeleton() {
  return (
    <div className="@container flex flex-col gap-4">
      <p className="sr-only">Loading the dashboard</p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className={`${BLOCK} h-7 w-48`} />
        <div className={`${BLOCK} h-5 w-24`} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className={`${BLOCK} h-28 rounded-card`} />
          ))}
        </div>
        <div className={`${BLOCK} h-40 rounded-card`} />
        <div className="grid gap-4 @min-[40rem]:grid-cols-2">
          {[0, 1].map((index) => (
            <div key={index} className={`${BLOCK} h-36 rounded-card`} />
          ))}
        </div>
        <div className={`${BLOCK} h-96 rounded-card`} />
        {/* The heat map card. */}
        <div className={`${BLOCK} h-96 rounded-card`} />
        {/* The comparison card. */}
        <div className={`${BLOCK} h-96 rounded-card`} />
        <div className={`${BLOCK} h-5 w-72 max-w-full`} />
        <div className="grid gap-4 @min-[52rem]:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`${BLOCK} h-64 rounded-card`} />
          ))}
        </div>
      </div>
    </div>
  );
}
