"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import {
  Search,
  Wind,
  Droplets,
  Loader2,
  Eye,
  Gauge,
  LocateFixed,
  RefreshCw,
  X,
  Sunrise,
  Sunset,
  Navigation,
  MapPin,
  Clock,
} from "lucide-react"
import { Toaster, toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import WeatherIcon from "@/components/weather-icon"
import WeatherAnimation from "@/components/weather-animation"
import ForecastCard from "@/components/forecast-card"
import WeatherSkeleton from "@/components/weather-skeleton"
import { PwaStatusControls } from "@/components/pwa-provider"

interface HourlyForecast {
  time: string
  temp: number
  icon: string
  description: string
}

interface DailyForecast {
  date: string
  temp: number
  tempMin?: number
  tempMax?: number
  icon: string
  description: string
}

interface WeatherData {
  city: string
  country: string
  date: string
  temp: number
  feels_like: number
  tempMin?: number
  tempMax?: number
  description: string
  icon: string
  windSpeed: number
  windDeg?: number
  humidity: number
  pressure: number
  visibility: number
  sunrise?: string
  sunset?: string
  coord?: { lat: number; lon: number }
  hourly?: HourlyForecast[]
  forecast: DailyForecast[]
  _cached?: boolean
  _cachedAt?: string
  _source?: string
}

type TemperatureUnit = "celsius" | "fahrenheit"

const DEFAULT_CITY = "Tokyo"
const POPULAR_CITIES = [
  "Tokyo",
  "London",
  "Abuja",
  "Lagos",
  "New York",
  "Paris",
  "Reykjavik",
  "San Francisco",
]
const RECENT_STORAGE_KEY = "atmosphere_recent_cities"
const UNIT_STORAGE_KEY = "atmosphere_temp_unit"

function getThemeBackdrop(icon?: string): {
  bg: string
  glowTop: string
  glowBottom: string
} {
  if (!icon) {
    return {
      bg: "from-slate-950 via-blue-950 to-slate-950",
      glowTop: "bg-sky-500/20",
      glowBottom: "bg-indigo-500/15",
    }
  }

  const prefix = icon.slice(0, 2)
  const isNight = icon.endsWith("n")

  if (prefix === "01") {
    return isNight
      ? {
          bg: "from-slate-950 via-indigo-950 to-zinc-950",
          glowTop: "bg-indigo-500/20",
          glowBottom: "bg-blue-600/15",
        }
      : {
          bg: "from-sky-950 via-blue-900 to-slate-950",
          glowTop: "bg-amber-400/20",
          glowBottom: "bg-sky-500/20",
        }
  }

  if (prefix === "02" || prefix === "03" || prefix === "04") {
    return {
      bg: "from-slate-900 via-slate-800 to-slate-950",
      glowTop: "bg-slate-400/15",
      glowBottom: "bg-blue-500/15",
    }
  }

  if (prefix === "09" || prefix === "10") {
    return {
      bg: "from-slate-950 via-sky-950 to-zinc-950",
      glowTop: "bg-cyan-500/20",
      glowBottom: "bg-blue-700/20",
    }
  }

  if (prefix === "11") {
    return {
      bg: "from-zinc-950 via-violet-950 to-slate-950",
      glowTop: "bg-violet-500/25",
      glowBottom: "bg-indigo-700/20",
    }
  }

  if (prefix === "13") {
    return {
      bg: "from-slate-900 via-cyan-950 to-slate-950",
      glowTop: "bg-cyan-300/20",
      glowBottom: "bg-sky-400/15",
    }
  }

  if (prefix === "50") {
    return {
      bg: "from-slate-900 via-teal-950 to-zinc-950",
      glowTop: "bg-teal-400/20",
      glowBottom: "bg-emerald-600/10",
    }
  }

  return {
    bg: "from-slate-950 via-blue-950 to-slate-950",
    glowTop: "bg-sky-500/20",
    glowBottom: "bg-indigo-500/15",
  }
}

function getCompassDirection(deg = 0): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
  return dirs[Math.round(deg / 45) % 8]
}

function getWindLabel(kmh: number): string {
  if (kmh < 6) return "Calm"
  if (kmh < 15) return "Light breeze"
  if (kmh < 28) return "Moderate breeze"
  if (kmh < 42) return "Fresh wind"
  return "Strong wind"
}

function getHumidityLabel(humidity: number): string {
  if (humidity < 35) return "Dry air"
  if (humidity <= 65) return "Comfortable"
  if (humidity <= 80) return "Humid"
  return "Very humid"
}

function getVisibilityLabel(meters: number): string {
  if (meters >= 9500) return "Crystal clear"
  if (meters >= 6000) return "Good visibility"
  if (meters >= 3000) return "Moderate haze"
  return "Low visibility"
}

function getPressureLabel(hpa: number): string {
  if (hpa < 1005) return "Low pressure"
  if (hpa <= 1020) return "Normal range"
  return "High pressure"
}

export default function WeatherApp() {
  const [searchQuery, setSearchQuery] = useState("")
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [locating, setLocating] = useState(false)
  const [unit, setUnit] = useState<TemperatureUnit>("celsius")
  const [error, setError] = useState<string | null>(null)
  const [recentCities, setRecentCities] = useState<string[]>([])
  const searchInputRef = useRef<HTMLInputElement>(null)
  const didInitRef = useRef(false)

  const convertTemp = useCallback(
    (temp: number): number => {
      return unit === "fahrenheit" ? Math.round((temp * 9) / 5 + 32) : Math.round(temp)
    },
    [unit]
  )

  const formatWind = useCallback(
    (kmh: number): { value: number; label: string } => {
      if (unit === "fahrenheit") {
        return { value: Math.round(kmh * 0.621371), label: "mph" }
      }
      return { value: Math.round(kmh), label: "km/h" }
    },
    [unit]
  )

  const formatVisibility = useCallback(
    (meters: number): { value: string; label: string } => {
      if (unit === "fahrenheit") {
        return { value: (meters / 1609.34).toFixed(1), label: "mi" }
      }
      return { value: (meters / 1000).toFixed(1), label: "km" }
    },
    [unit]
  )

  const formatFullDate = useCallback((dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "short",
    })
  }, [])

  const formatDayShort = useCallback((dateString: string, index: number): string => {
    if (index === 0) return "Tomorrow"
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
    })
  }, [])

  const formatTimeShort = useCallback((dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  }, [])

  const saveRecentCity = useCallback((cityName: string) => {
    setRecentCities((prev) => {
      const next = [
        cityName,
        ...prev.filter((c) => c.toLowerCase() !== cityName.toLowerCase()),
      ].slice(0, 4)
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const fetchWeather = useCallback(
    async (
      params: { city?: string; lat?: number; lon?: number },
      options: { skipCache?: boolean; notify?: boolean; silent?: boolean } = {}
    ) => {
      const { skipCache = false, notify = false, silent = false } = options
      const isInitial = !weatherData

      if (skipCache && !isInitial) {
        setRefreshing(true)
      } else if (!silent) {
        setLoading(true)
      }
      setError(null)

      try {
        const qs = new URLSearchParams()
        if (params.lat !== undefined && params.lon !== undefined) {
          qs.set("lat", String(params.lat))
          qs.set("lon", String(params.lon))
        } else if (params.city) {
          qs.set("city", params.city.trim())
        }
        if (skipCache) {
          qs.set("skipCache", "true")
        }

        const response = await fetch(`/api/weather?${qs.toString()}`)
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.message || `Error: ${response.status} ${response.statusText}`)
        }

        const data: WeatherData = await response.json()
        if (!data.city || !Array.isArray(data.forecast)) {
          throw new Error("Invalid weather data received")
        }

        setWeatherData(data)
        if (data.city && data.city !== "Current Location") {
          saveRecentCity(data.city)
        }

        if (notify) {
          toast.success(`Updated weather for ${data.city}`, {
            description: data._cached ? "Loaded from cache" : "Latest conditions fetched",
          })
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error occurred"
        setError(errorMessage)
        toast.error("Unable to load weather", { description: errorMessage })
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [saveRecentCity, weatherData]
  )

  // Hydrate preferences & fetch initial city once
  useEffect(() => {
    if (didInitRef.current) return
    didInitRef.current = true

    try {
      const savedUnit = localStorage.getItem(UNIT_STORAGE_KEY)
      if (savedUnit === "celsius" || savedUnit === "fahrenheit") {
        setUnit(savedUnit)
      }
      const savedRecent = localStorage.getItem(RECENT_STORAGE_KEY)
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent)
        if (Array.isArray(parsed)) {
          setRecentCities(parsed.filter((item): item is string => typeof item === "string"))
        }
      }
    } catch {
      // Ignore storage errors
    }

    fetchWeather({ city: DEFAULT_CITY }, { silent: false, notify: false })
  }, [fetchWeather])

  // Keyboard shortcut: "/" focuses search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      if (!isTyping && e.key === "/") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleUnitChange = (nextUnit: TemperatureUnit) => {
    setUnit(nextUnit)
    try {
      localStorage.setItem(UNIT_STORAGE_KEY, nextUnit)
    } catch {
      // Ignore storage errors
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    if (!trimmed) {
      toast.error("Enter a city name to search")
      return
    }
    fetchWeather({ city: trimmed })
    setSearchQuery("")
    searchInputRef.current?.blur()
  }

  const handleUseMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        fetchWeather(
          {
            lat: Number(position.coords.latitude.toFixed(4)),
            lon: Number(position.coords.longitude.toFixed(4)),
          },
          { notify: true }
        )
      },
      (geoErr) => {
        setLocating(false)
        toast.error("Location unavailable", {
          description: geoErr.message || "Please allow location access or search by city.",
        })
      },
      { timeout: 8000 }
    )
  }

  const theme = useMemo(() => getThemeBackdrop(weatherData?.icon), [weatherData?.icon])

  const cityChips = useMemo(() => {
    const combined = [...recentCities, ...POPULAR_CITIES]
    const seen = new Set<string>()
    return combined.filter((name) => {
      const key = name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }).slice(0, 8)
  }, [recentCities])

  const forecastBounds = useMemo(() => {
    if (!weatherData?.forecast?.length) return { min: 0, max: 30 }
    const mins = weatherData.forecast.map((d) => convertTemp(d.tempMin ?? d.temp - 2))
    const maxs = weatherData.forecast.map((d) => convertTemp(d.tempMax ?? d.temp + 2))
    return {
      min: Math.min(...mins),
      max: Math.max(...maxs),
    }
  }, [weatherData?.forecast, convertTemp])

  const daylightProgress = useMemo(() => {
    if (!weatherData?.sunrise || !weatherData?.sunset) return 55
    const start = new Date(weatherData.sunrise).getTime()
    const end = new Date(weatherData.sunset).getTime()
    const now = Date.now()
    if (end <= start) return 50
    return Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100))
  }, [weatherData?.sunrise, weatherData?.sunset])

  const windDisplay = weatherData ? formatWind(weatherData.windSpeed) : { value: 0, label: "km/h" }
  const visibilityDisplay = weatherData
    ? formatVisibility(weatherData.visibility)
    : { value: "10.0", label: "km" }

  return (
    <main
      className={`relative min-h-screen bg-gradient-to-br ${theme.bg} text-white transition-colors duration-1000 overflow-x-hidden`}
    >
      <Toaster position="top-right" theme="dark" richColors />

      {/* Ambient background glow orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute -top-32 -left-24 h-96 w-96 rounded-full blur-3xl transition-colors duration-1000 ${theme.glowTop}`}
        />
        <div
          className={`absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full blur-3xl transition-colors duration-1000 ${theme.glowBottom}`}
        />
        {weatherData && <WeatherAnimation icon={weatherData.icon} />}
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {/* Top Bar */}
        <header className="flex flex-col gap-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md shadow-inner">
                <WeatherIcon icon={weatherData?.icon ?? "01d"} size={22} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">Atmosphere</h1>
                <p className="text-xs text-slate-300/80">Real-time Weather & Forecast</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <PwaStatusControls />

              {/* Data Source Indicator */}
              {weatherData && (
                <div
                  className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md"
                  title="Active weather data source"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      weatherData._source === "openweathermap"
                        ? "bg-emerald-400"
                        : weatherData._source === "laravel"
                        ? "bg-sky-400"
                        : "bg-amber-400"
                    }`}
                  />
                  <span>
                    {weatherData._source === "openweathermap"
                      ? "Live · OpenWeather"
                      : weatherData._source === "laravel"
                      ? "Laravel API"
                      : "Demo Fallback"}
                  </span>
                </div>
              )}

              {/* Refresh Button */}
              <button
                type="button"
                onClick={() =>
                  weatherData &&
                  fetchWeather({ city: weatherData.city }, { skipCache: true, notify: true })
                }
                disabled={!weatherData || refreshing || loading}
                aria-label="Refresh weather data"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07] text-slate-200 hover:bg-white/15 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              </button>

              {/* Segmented Temperature Unit Toggle */}
              <div
                className="relative inline-flex rounded-xl border border-white/15 bg-white/[0.07] p-1 backdrop-blur-md"
                role="group"
                aria-label="Temperature unit"
              >
                {(["celsius", "fahrenheit"] as const).map((targetUnit) => {
                  const active = unit === targetUnit
                  return (
                    <button
                      key={targetUnit}
                      type="button"
                      onClick={() => handleUnitChange(targetUnit)}
                      className={`relative z-10 px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        active ? "text-slate-950" : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="unit-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-white shadow-sm -z-10"
                        />
                      )}
                      {targetUnit === "celsius" ? "°C" : "°F"}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Search & Location Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <form onSubmit={handleSearch} className="relative flex-1 flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300/75"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city (e.g. Abuja, London, Tokyo)..."
                  aria-label="Search city"
                  className="w-full h-11 rounded-2xl border border-white/15 bg-white/[0.08] pl-10 pr-16 text-sm text-white placeholder:text-slate-300/60 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-sky-400/70 focus:border-sky-300/50 transition-all"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <kbd className="hidden md:inline-flex absolute right-3 top-1/2 -translate-y-1/2 items-center rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[11px] font-mono text-slate-300/70">
                    /
                  </kbd>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-11 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 font-semibold text-sm transition-all shadow-lg shadow-sky-500/20 disabled:opacity-50 cursor-pointer shrink-0"
              >
                {loading && !weatherData ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  "Search"
                )}
              </button>
            </form>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="h-11 px-4 rounded-2xl border border-white/15 bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-slate-100 inline-flex items-center justify-center gap-2 backdrop-blur-xl transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              {locating ? (
                <Loader2 size={16} className="animate-spin text-sky-300" />
              ) : (
                <LocateFixed size={16} className="text-sky-300" />
              )}
              <span>My Location</span>
            </button>
          </div>

          {/* Quick-Pick & Recent Cities */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {cityChips.map((chip) => {
              const isActive =
                weatherData?.city.toLowerCase() === chip.toLowerCase()
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => fetchWeather({ city: chip })}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer border ${
                    isActive
                      ? "bg-white text-slate-950 border-white shadow-sm"
                      : "bg-white/[0.06] text-slate-200 border-white/10 hover:bg-white/[0.14]"
                  }`}
                >
                  {chip}
                </button>
              )
            })}
          </div>
        </header>

        {/* Dismissible Error Banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-100 backdrop-blur-md"
              role="alert"
            >
              <div>
                <span className="font-semibold">Could not fetch weather: </span>
                <span className="text-rose-100/90">{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="rounded-lg p-1 hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Dashboard */}
        {loading && !weatherData ? (
          <WeatherSkeleton />
        ) : weatherData ? (
          <motion.div
            key={weatherData.city + weatherData.date}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Hero Current Weather Card */}
            <section className="lg:col-span-5 rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-6 md:p-8 shadow-2xl flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200/90 mb-2">
                      <MapPin size={13} />
                      <span>
                        {weatherData.city}, {weatherData.country}
                      </span>
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight text-white">
                      {weatherData.city}
                    </h2>
                    <p className="text-sm text-slate-300/80 mt-0.5">
                      {formatFullDate(weatherData.date)}
                    </p>
                  </div>

                  {weatherData.coord && (
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-mono text-slate-300/80">
                      {weatherData.coord.lat.toFixed(2)}°, {weatherData.coord.lon.toFixed(2)}°
                    </span>
                  )}
                </div>

                {/* Big Temperature & Icon */}
                <div className="my-8 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-6xl sm:text-7xl font-bold tracking-tighter tabular-nums text-white leading-none">
                      {convertTemp(weatherData.temp)}°
                      <span className="text-3xl sm:text-4xl font-medium text-slate-300 ml-1">
                        {unit === "celsius" ? "C" : "F"}
                      </span>
                    </div>
                    <p className="mt-3 text-lg font-medium capitalize text-slate-100">
                      {weatherData.description}
                    </p>
                    <p className="mt-1 text-sm text-slate-300/80 tabular-nums">
                      Feels like {convertTemp(weatherData.feels_like)}° · H:{" "}
                      {convertTemp(weatherData.tempMax ?? weatherData.temp + 2)}° · L:{" "}
                      {convertTemp(weatherData.tempMin ?? weatherData.temp - 3)}°
                    </p>
                  </div>

                  <div className="shrink-0 pr-1">
                    <WeatherIcon icon={weatherData.icon} size={86} glow />
                  </div>
                </div>
              </div>

              {/* Daylight & Cache Status */}
              <div className="space-y-3 pt-4 border-t border-white/10">
                {weatherData.sunrise && weatherData.sunset && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Sunrise size={14} className="text-amber-300" />
                        Sunrise {formatTimeShort(weatherData.sunrise)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Sunset size={14} className="text-orange-300" />
                        Sunset {formatTimeShort(weatherData.sunset)}
                      </span>
                    </div>
                    <div className="relative h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400"
                        style={{ width: `${daylightProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-300/75">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} />
                    {weatherData._cached && weatherData._cachedAt
                      ? `Cached at ${formatTimeShort(weatherData._cachedAt)}`
                      : `Updated ${formatTimeShort(weatherData.date)}`}
                  </span>
                  {weatherData._cached && (
                    <button
                      type="button"
                      onClick={() =>
                        fetchWeather({ city: weatherData.city }, { skipCache: true, notify: true })
                      }
                      className="text-sky-300 hover:text-sky-200 font-medium underline underline-offset-2 cursor-pointer"
                    >
                      Refresh live
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Right Column: Hourly + 5-Day Forecast */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              {/* Hourly Outlook */}
              {weatherData.hourly && weatherData.hourly.length > 0 && (
                <section className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between mb-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300/80">
                      Hourly Outlook
                    </h3>
                    <span className="text-xs text-slate-300/60">Next 24 hours</span>
                  </div>
                  <div className="grid grid-flow-col auto-cols-[minmax(78px,1fr)] gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                    {weatherData.hourly.map((slot, idx) => (
                      <div
                        key={slot.time}
                        className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-3 hover:bg-white/[0.08] transition-colors"
                      >
                        <span className="text-xs font-medium text-slate-300/80">
                          {idx === 0
                            ? "Now"
                            : new Date(slot.time).toLocaleTimeString("en-US", {
                                hour: "numeric",
                              })}
                        </span>
                        <WeatherIcon icon={slot.icon} size={24} />
                        <span className="text-sm font-semibold tabular-nums text-white">
                          {convertTemp(slot.temp)}°
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Multi-Day Forecast */}
              <section className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 shadow-xl flex-1">
                <div className="flex items-center justify-between mb-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300/80">
                    {weatherData.forecast.length}-Day Forecast
                  </h3>
                  <span className="text-xs text-slate-300/60">Low / High</span>
                </div>
                <div className="space-y-2.5">
                  {weatherData.forecast.slice(0, 5).map((day, index) => (
                    <ForecastCard
                      key={day.date + index}
                      index={index}
                      date={formatDayShort(day.date, index)}
                      description={day.description}
                      tempMin={convertTemp(day.tempMin ?? day.temp - 2)}
                      tempMax={convertTemp(day.tempMax ?? day.temp + 2)}
                      globalMin={forecastBounds.min}
                      globalMax={forecastBounds.max}
                      icon={day.icon}
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* Bottom Atmospheric Metrics Grid */}
            <section className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Wind */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-300/80 text-xs font-semibold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5">
                    <Wind size={14} className="text-sky-300" />
                    Wind
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-200">
                    <Navigation
                      size={12}
                      className="text-sky-300"
                      style={{ transform: `rotate(${weatherData.windDeg ?? 0}deg)` }}
                    />
                    {getCompassDirection(weatherData.windDeg)}
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums text-white">
                    {windDisplay.value}
                  </span>
                  <span className="text-sm text-slate-300">{windDisplay.label}</span>
                </div>
                <p className="text-xs text-slate-300/80">{getWindLabel(weatherData.windSpeed)}</p>
              </div>

              {/* Humidity */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-300/80 text-xs font-semibold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5">
                    <Droplets size={14} className="text-cyan-300" />
                    Humidity
                  </span>
                  <span className="text-slate-200 normal-case font-medium">
                    {getHumidityLabel(weatherData.humidity)}
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tabular-nums text-white">
                    {weatherData.humidity}
                  </span>
                  <span className="text-sm text-slate-300">%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-300"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, weatherData.humidity)}%` }}
                    transition={{ duration: 0.7 }}
                  />
                </div>
              </div>

              {/* Visibility */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-300/80 text-xs font-semibold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye size={14} className="text-indigo-300" />
                    Visibility
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums text-white">
                    {visibilityDisplay.value}
                  </span>
                  <span className="text-sm text-slate-300">{visibilityDisplay.label}</span>
                </div>
                <p className="text-xs text-slate-300/80">
                  {getVisibilityLabel(weatherData.visibility)}
                </p>
              </div>

              {/* Pressure */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-2xl p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-300/80 text-xs font-semibold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5">
                    <Gauge size={14} className="text-amber-300" />
                    Pressure
                  </span>
                  <span className="text-slate-200 normal-case font-medium">
                    {getPressureLabel(weatherData.pressure)}
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums text-white">
                    {weatherData.pressure}
                  </span>
                  <span className="text-sm text-slate-300">hPa</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400"
                    style={{
                      width: `${Math.max(
                        10,
                        Math.min(100, ((weatherData.pressure - 980) / 60) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </section>
          </motion.div>
        ) : null}

        <footer className="mt-8 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300/75">
          <p>
            Created by{" "}
            <span className="font-semibold tracking-wide text-white">
              ABDULRAHAMAN KEHINDE
            </span>
          </p>
          <p className="text-slate-300/60">
            Weather data powered by OpenWeatherMap · Press <kbd className="font-mono">/</kbd> to search
          </p>
        </footer>
      </div>
    </main>
  )
}
