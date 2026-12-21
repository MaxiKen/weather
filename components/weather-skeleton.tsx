export default function WeatherSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
      {/* Left Hero Skeleton */}
      <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-white/[0.06] p-6 md:p-8 flex flex-col justify-between min-h-[340px]">
        <div className="space-y-3">
          <div className="h-5 w-32 rounded-full bg-white/10" />
          <div className="h-8 w-48 rounded-xl bg-white/15" />
          <div className="h-4 w-36 rounded-lg bg-white/10" />
        </div>
        <div className="my-8 flex items-center gap-5">
          <div className="h-20 w-20 rounded-full bg-white/15" />
          <div className="space-y-3">
            <div className="h-14 w-36 rounded-2xl bg-white/15" />
            <div className="h-4 w-28 rounded-lg bg-white/10" />
          </div>
        </div>
        <div className="h-12 w-full rounded-2xl bg-white/10" />
      </div>

      {/* Right Column Skeleton */}
      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5">
          <div className="h-4 w-32 rounded bg-white/10 mb-4" />
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-white/10" />
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 space-y-3">
          <div className="h-4 w-36 rounded bg-white/10 mb-3" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-2xl bg-white/10" />
          ))}
        </div>
      </div>

      {/* Bottom Metrics Skeleton */}
      <div className="lg:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-3xl border border-white/10 bg-white/[0.06] p-5" />
        ))}
      </div>
    </div>
  )
}
