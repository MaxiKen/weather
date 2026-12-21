import WeatherSkeleton from "@/components/weather-skeleton"

export default function Loading() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 p-4 md:p-8">
      <div className="max-w-6xl mx-auto pt-12">
        <WeatherSkeleton />
      </div>
    </main>
  )
}
