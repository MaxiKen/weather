"use client"

import { motion } from "framer-motion"
import WeatherIcon from "./weather-icon"

interface ForecastCardProps {
  date: string
  description: string
  tempMin: number
  tempMax: number
  globalMin: number
  globalMax: number
  icon: string
  index: number
}

export default function ForecastCard({
  date,
  description,
  tempMin,
  tempMax,
  globalMin,
  globalMax,
  icon,
  index,
}: ForecastCardProps) {
  const span = Math.max(1, globalMax - globalMin)
  const leftPercent = Math.max(0, Math.min(100, ((tempMin - globalMin) / span) * 100))
  const widthPercent = Math.max(14, Math.min(100 - leftPercent, ((tempMax - tempMin) / span) * 100))

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.05 }}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 hover:bg-white/[0.08] transition-colors"
    >
      <div className="min-w-[96px]">
        <p className="text-sm font-semibold text-white">{date}</p>
        <p className="text-xs text-slate-300/80 capitalize truncate max-w-[115px]">{description}</p>
      </div>

      <div className="flex items-center justify-center shrink-0">
        <WeatherIcon icon={icon} size={28} />
      </div>

      <div className="flex items-center gap-2.5 flex-1 max-w-[180px]">
        <span className="text-xs font-medium text-slate-300/80 tabular-nums w-8 text-right">
          {tempMin}°
        </span>
        <div className="relative h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
          <div
            className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300"
            style={{
              left: `${leftPercent}%`,
              width: `${widthPercent}%`,
            }}
          />
        </div>
        <span className="text-sm font-semibold text-white tabular-nums w-8">
          {tempMax}°
        </span>
      </div>
    </motion.div>
  )
}
