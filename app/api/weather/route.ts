import { NextResponse } from "next/server"

interface ForecastItem {
  dt: number
  main: {
    temp: number
    temp_min?: number
    temp_max?: number
  }
  weather: {
    id: number
    main: string
    description: string
    icon: string
  }[]
}

interface WeatherResponse {
  name: string
  coord?: { lat: number; lon: number }
  sys: {
    country: string
    sunrise?: number
    sunset?: number
  }
  timezone?: number
  main: {
    temp: number
    feels_like: number
    temp_min?: number
    temp_max?: number
    humidity: number
    pressure: number
  }
  weather: {
    id: number
    main: string
    description: string
    icon: string
  }[]
  wind: {
    speed: number
    deg?: number
  }
  visibility: number
  dt: number
}

interface ForecastResponse {
  list: ForecastItem[]
  city: {
    name: string
    country: string
  }
}

export interface HourlyForecast {
  time: string
  temp: number
  icon: string
  description: string
}

export interface DailyForecast {
  date: string
  temp: number
  tempMin: number
  tempMax: number
  icon: string
  description: string
}

export interface WeatherPayload {
  city: string
  country: string
  date: string
  temp: number
  feels_like: number
  tempMin: number
  tempMax: number
  description: string
  icon: string
  windSpeed: number
  windDeg: number
  humidity: number
  pressure: number
  visibility: number
  sunrise?: string
  sunset?: string
  coord?: { lat: number; lon: number }
  hourly: HourlyForecast[]
  forecast: DailyForecast[]
  _source?: string
}

interface CacheItem {
  data: WeatherPayload
  timestamp: number
}

// Cache management (30 minutes)
const cache: Record<string, CacheItem> = {}
const CACHE_DURATION = 30 * 60 * 1000

function getCachedData(key: string): WeatherPayload | null {
  const item = cache[key]
  if (!item) return null

  if (Date.now() - item.timestamp > CACHE_DURATION) {
    delete cache[key]
    return null
  }

  return item.data
}

function setCachedData(key: string, data: WeatherPayload): void {
  cache[key] = {
    data,
    timestamp: Date.now(),
  }
}

const PRESET_MOCK_WEATHER: Record<
  string,
  Omit<WeatherPayload, "date" | "hourly" | "forecast" | "_source" | "sunrise" | "sunset"> & {
    forecastTemplates: Array<{ tempOffset: number; spread: number; icon: string; description: string }>
  }
> = {
  tokyo: {
    city: "Tokyo",
    country: "JP",
    temp: 18,
    feels_like: 17,
    tempMin: 14,
    tempMax: 21,
    description: "clear sky",
    icon: "01d",
    windSpeed: 12,
    windDeg: 135,
    humidity: 54,
    pressure: 1018,
    visibility: 10000,
    coord: { lat: 35.6762, lon: 139.6503 },
    forecastTemplates: [
      { tempOffset: 1, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: -2, spread: 3, icon: "10d", description: "light rain" },
      { tempOffset: 2, spread: 4, icon: "01d", description: "clear sky" },
      { tempOffset: 3, spread: 5, icon: "01d", description: "sunny" },
      { tempOffset: 0, spread: 3, icon: "03d", description: "scattered clouds" },
    ],
  },
  london: {
    city: "London",
    country: "GB",
    temp: 11,
    feels_like: 9,
    tempMin: 8,
    tempMax: 13,
    description: "light rain",
    icon: "10d",
    windSpeed: 19,
    windDeg: 245,
    humidity: 82,
    pressure: 1009,
    visibility: 8500,
    coord: { lat: 51.5074, lon: -0.1278 },
    forecastTemplates: [
      { tempOffset: 1, spread: 3, icon: "04d", description: "overcast clouds" },
      { tempOffset: 2, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: -1, spread: 3, icon: "09d", description: "shower rain" },
      { tempOffset: 3, spread: 4, icon: "01d", description: "clear sky" },
      { tempOffset: 1, spread: 3, icon: "03d", description: "scattered clouds" },
    ],
  },
  abuja: {
    city: "Abuja",
    country: "NG",
    temp: 31,
    feels_like: 33,
    tempMin: 23,
    tempMax: 34,
    description: "clear sky",
    icon: "01d",
    windSpeed: 10,
    windDeg: 75,
    humidity: 42,
    pressure: 1012,
    visibility: 10000,
    coord: { lat: 9.0765, lon: 7.3986 },
    forecastTemplates: [
      { tempOffset: 1, spread: 5, icon: "01d", description: "sunny" },
      { tempOffset: -1, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: 0, spread: 5, icon: "01d", description: "clear sky" },
      { tempOffset: 2, spread: 5, icon: "01d", description: "clear sky" },
      { tempOffset: -2, spread: 4, icon: "03d", description: "scattered clouds" },
    ],
  },
  lagos: {
    city: "Lagos",
    country: "NG",
    temp: 29,
    feels_like: 34,
    tempMin: 25,
    tempMax: 32,
    description: "scattered clouds",
    icon: "03d",
    windSpeed: 16,
    windDeg: 210,
    humidity: 78,
    pressure: 1011,
    visibility: 9000,
    coord: { lat: 6.5244, lon: 3.3792 },
    forecastTemplates: [
      { tempOffset: -1, spread: 3, icon: "11d", description: "thunderstorm" },
      { tempOffset: 0, spread: 3, icon: "10d", description: "moderate rain" },
      { tempOffset: 1, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: 2, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: 0, spread: 3, icon: "10d", description: "light rain" },
    ],
  },
  "new york": {
    city: "New York",
    country: "US",
    temp: 7,
    feels_like: 4,
    tempMin: 3,
    tempMax: 10,
    description: "broken clouds",
    icon: "04d",
    windSpeed: 21,
    windDeg: 300,
    humidity: 61,
    pressure: 1016,
    visibility: 10000,
    coord: { lat: 40.7128, lon: -74.006 },
    forecastTemplates: [
      { tempOffset: -3, spread: 3, icon: "13d", description: "light snow" },
      { tempOffset: 2, spread: 4, icon: "01d", description: "clear sky" },
      { tempOffset: 4, spread: 5, icon: "02d", description: "few clouds" },
      { tempOffset: 1, spread: 4, icon: "03d", description: "scattered clouds" },
      { tempOffset: -1, spread: 3, icon: "10d", description: "light rain" },
    ],
  },
  paris: {
    city: "Paris",
    country: "FR",
    temp: 13,
    feels_like: 12,
    tempMin: 9,
    tempMax: 16,
    description: "few clouds",
    icon: "02d",
    windSpeed: 14,
    windDeg: 185,
    humidity: 67,
    pressure: 1015,
    visibility: 10000,
    coord: { lat: 48.8566, lon: 2.3522 },
    forecastTemplates: [
      { tempOffset: 1, spread: 4, icon: "03d", description: "scattered clouds" },
      { tempOffset: -1, spread: 3, icon: "10d", description: "light rain" },
      { tempOffset: 2, spread: 4, icon: "01d", description: "clear sky" },
      { tempOffset: 3, spread: 5, icon: "01d", description: "clear sky" },
      { tempOffset: 0, spread: 3, icon: "02d", description: "few clouds" },
    ],
  },
  reykjavik: {
    city: "Reykjavik",
    country: "IS",
    temp: -2,
    feels_like: -7,
    tempMin: -5,
    tempMax: 1,
    description: "light snow",
    icon: "13d",
    windSpeed: 26,
    windDeg: 25,
    humidity: 85,
    pressure: 1002,
    visibility: 6000,
    coord: { lat: 64.1466, lon: -21.9426 },
    forecastTemplates: [
      { tempOffset: -1, spread: 3, icon: "13d", description: "snow" },
      { tempOffset: 2, spread: 3, icon: "04d", description: "broken clouds" },
      { tempOffset: 1, spread: 3, icon: "03d", description: "scattered clouds" },
      { tempOffset: 0, spread: 2, icon: "13d", description: "light snow" },
      { tempOffset: 3, spread: 4, icon: "02d", description: "few clouds" },
    ],
  },
  "san francisco": {
    city: "San Francisco",
    country: "US",
    temp: 15,
    feels_like: 14,
    tempMin: 11,
    tempMax: 18,
    description: "mist",
    icon: "50d",
    windSpeed: 18,
    windDeg: 280,
    humidity: 80,
    pressure: 1017,
    visibility: 5000,
    coord: { lat: 37.7749, lon: -122.4194 },
    forecastTemplates: [
      { tempOffset: 2, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: 3, spread: 4, icon: "01d", description: "clear sky" },
      { tempOffset: 1, spread: 3, icon: "50d", description: "mist" },
      { tempOffset: 2, spread: 4, icon: "02d", description: "few clouds" },
      { tempOffset: 4, spread: 5, icon: "01d", description: "clear sky" },
    ],
  },
}

function buildMockHourly(baseTemp: number, baseIcon: string, baseDesc: string): HourlyForecast[] {
  const now = new Date()
  const offsets = [0, 1, 2, 1, -1, -2, -3, -2]
  return offsets.map((offset, idx) => {
    const t = new Date(now.getTime() + idx * 3 * 60 * 60 * 1000)
    const hour = t.getHours()
    const isNight = hour < 6 || hour >= 19
    const iconCode = baseIcon.slice(0, 2) + (isNight ? "n" : "d")
    return {
      time: t.toISOString(),
      temp: Math.round(baseTemp + offset),
      icon: iconCode,
      description: baseDesc,
    }
  })
}

function buildSunTimes(now: Date): { sunrise: string; sunset: string } {
  const sunrise = new Date(now)
  sunrise.setHours(6, 24, 0, 0)
  const sunset = new Date(now)
  sunset.setHours(18, 18, 0, 0)
  return {
    sunrise: sunrise.toISOString(),
    sunset: sunset.toISOString(),
  }
}

function getMockWeatherData(cityInput: string, lat?: string | null, lon?: string | null): WeatherPayload {
  const now = new Date()
  const { sunrise, sunset } = buildSunTimes(now)

  const normalized = cityInput.trim().toLowerCase()
  const buildForecast = (
    baseTemp: number,
    templates: Array<{ tempOffset: number; spread: number; icon: string; description: string }>
  ): DailyForecast[] =>
    templates.map((item, idx) => {
      const date = new Date(now)
      date.setDate(now.getDate() + idx + 1)
      const temp = Math.round(baseTemp + item.tempOffset)
      return {
        date: date.toISOString(),
        temp,
        tempMin: temp - Math.ceil(item.spread / 2),
        tempMax: temp + Math.floor(item.spread / 2),
        icon: item.icon,
        description: item.description,
      }
    })

  // If coordinates were provided without a matching preset city name, use Abuja or nearest readable label
  if (lat && lon && !PRESET_MOCK_WEATHER[normalized]) {
    const latNum = Number(lat)
    const lonNum = Number(lon)
    const label = cityInput && cityInput !== "Current Location" ? cityInput : "Current Location"
    return {
      city: label,
      country: "LOC",
      date: now.toISOString(),
      temp: 24,
      feels_like: 25,
      tempMin: 19,
      tempMax: 27,
      description: "few clouds",
      icon: "02d",
      windSpeed: 13,
      windDeg: 160,
      humidity: 58,
      pressure: 1015,
      visibility: 10000,
      sunrise,
      sunset,
      coord: {
        lat: Number.isFinite(latNum) ? Number(latNum.toFixed(2)) : 9.08,
        lon: Number.isFinite(lonNum) ? Number(lonNum.toFixed(2)) : 7.4,
      },
      hourly: buildMockHourly(24, "02d", "few clouds"),
      forecast: buildForecast(24, [
        { tempOffset: 1, spread: 4, icon: "01d", description: "clear sky" },
        { tempOffset: -1, spread: 4, icon: "03d", description: "scattered clouds" },
        { tempOffset: 0, spread: 3, icon: "10d", description: "light rain" },
        { tempOffset: 2, spread: 4, icon: "01d", description: "sunny" },
        { tempOffset: 1, spread: 4, icon: "02d", description: "few clouds" },
      ]),
      _source: "mock",
    }
  }

  const preset = PRESET_MOCK_WEATHER[normalized]
  if (preset) {
    return {
      city: preset.city,
      country: preset.country,
      date: now.toISOString(),
      temp: preset.temp,
      feels_like: preset.feels_like,
      tempMin: preset.tempMin,
      tempMax: preset.tempMax,
      description: preset.description,
      icon: preset.icon,
      windSpeed: preset.windSpeed,
      windDeg: preset.windDeg,
      humidity: preset.humidity,
      pressure: preset.pressure,
      visibility: preset.visibility,
      sunrise,
      sunset,
      coord: preset.coord,
      hourly: buildMockHourly(preset.temp, preset.icon, preset.description),
      forecast: buildForecast(preset.temp, preset.forecastTemplates),
      _source: "mock",
    }
  }

  const hash = Array.from(normalized).reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const conditions = [
    { icon: "01d", description: "clear sky" },
    { icon: "02d", description: "few clouds" },
    { icon: "03d", description: "scattered clouds" },
    { icon: "10d", description: "light rain" },
    { icon: "11d", description: "thunderstorm" },
    { icon: "13d", description: "light snow" },
    { icon: "50d", description: "mist" },
  ]
  const current = conditions[hash % conditions.length]
  const temp = current.icon === "13d" ? -1 + (hash % 4) : 11 + (hash % 20)
  const formattedCity = cityInput
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ")

  return {
    city: formattedCity || "London",
    country: "DEMO",
    date: now.toISOString(),
    temp,
    feels_like: temp - 1,
    tempMin: temp - 4,
    tempMax: temp + 3,
    description: current.description,
    icon: current.icon,
    windSpeed: 8 + (hash % 18),
    windDeg: (hash * 37) % 360,
    humidity: 45 + (hash % 45),
    pressure: 1005 + (hash % 20),
    visibility: 7000 + (hash % 4) * 1000,
    sunrise,
    sunset,
    hourly: buildMockHourly(temp, current.icon, current.description),
    forecast: buildForecast(temp, [
      { tempOffset: 1, spread: 4, ...conditions[(hash + 1) % conditions.length] },
      { tempOffset: -1, spread: 3, ...conditions[(hash + 2) % conditions.length] },
      { tempOffset: 2, spread: 5, ...conditions[(hash + 3) % conditions.length] },
      { tempOffset: 0, spread: 4, ...conditions[(hash + 4) % conditions.length] },
      { tempOffset: 1, spread: 4, ...conditions[(hash + 5) % conditions.length] },
    ]),
    _source: "mock",
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const lat = searchParams.get("lat")
  const lon = searchParams.get("lon")
  const city = searchParams.get("city") || (lat && lon ? "Current Location" : "Tokyo")

  const skipCache = searchParams.get("skipCache") === "true"
  const cacheKey = lat && lon ? `weather:coords:${lat},${lon}` : `weather:${city.toLowerCase()}`

  if (!skipCache) {
    const cachedData = getCachedData(cacheKey)
    if (cachedData) {
      return NextResponse.json({
        ...cachedData,
        _cached: true,
        _cachedAt: new Date(cache[cacheKey].timestamp).toISOString(),
      })
    }
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    let responseData: WeatherPayload | undefined

    // 1. Optional Laravel backend
    if (apiUrl && !lat && !lon) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 1500)
        const response = await fetch(`${apiUrl}/api/weather?city=${encodeURIComponent(city)}`, {
          headers: { "Cache-Control": "no-cache" },
          signal: controller.signal,
        })
        clearTimeout(timeoutId)

        if (response.ok) {
          const raw = (await response.json()) as Partial<WeatherPayload>
          if (raw.city && Array.isArray(raw.forecast)) {
            responseData = {
              city: raw.city,
              country: raw.country ?? "",
              date: raw.date ?? new Date().toISOString(),
              temp: raw.temp ?? 0,
              feels_like: raw.feels_like ?? raw.temp ?? 0,
              tempMin: raw.tempMin ?? Math.round((raw.temp ?? 0) - 3),
              tempMax: raw.tempMax ?? Math.round((raw.temp ?? 0) + 3),
              description: raw.description ?? raw.forecast[0]?.description ?? "clear sky",
              icon: raw.icon ?? "01d",
              windSpeed: raw.windSpeed ?? 0,
              windDeg: raw.windDeg ?? 0,
              humidity: raw.humidity ?? 50,
              pressure: raw.pressure ?? 1013,
              visibility: raw.visibility ?? 10000,
              hourly: raw.hourly ?? buildMockHourly(raw.temp ?? 15, raw.icon ?? "01d", raw.description ?? "clear sky"),
              forecast: raw.forecast.map((d) => ({
                ...d,
                tempMin: d.tempMin ?? Math.round(d.temp - 2),
                tempMax: d.tempMax ?? Math.round(d.temp + 2),
              })),
              _source: "laravel",
            }
          }
        }
      } catch {
        // Fall through to OpenWeatherMap / mock fallback
      }
    }

    // 2. Direct OpenWeatherMap API
    const apiKey = process.env.OPENWEATHER_API_KEY || process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY
    const openWeatherBaseUrl =
      process.env.NEXT_PUBLIC_OPENWEATHER_API_URL || "https://api.openweathermap.org/data/2.5/weather"

    if (!responseData && apiKey) {
      try {
        const queryPart =
          lat && lon
            ? `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
            : `q=${encodeURIComponent(city)}`

        const weatherUrl = `${openWeatherBaseUrl}?${queryPart}&appid=${apiKey}&units=metric`
        const weatherResponse = await fetch(weatherUrl, { cache: "no-store" })

        if (!weatherResponse.ok) {
          const errJson = await weatherResponse.json().catch(() => ({}))
          return NextResponse.json(
            {
              error: "Failed to fetch weather data",
              message: errJson.message || `City not found (${weatherResponse.status})`,
            },
            { status: weatherResponse.status }
          )
        }

        const weatherData: WeatherResponse = await weatherResponse.json()

        const forecastResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?${queryPart}&appid=${apiKey}&units=metric`,
          { cache: "no-store" }
        )

        if (!forecastResponse.ok) {
          throw new Error(`OpenWeather forecast API error: ${forecastResponse.status}`)
        }

        const forecastData: ForecastResponse = await forecastResponse.json()

        // Group forecast items by day for accurate daily min/max
        const groupedDays = new Map<string, ForecastItem[]>()
        const todayKey = new Date(weatherData.dt * 1000).toISOString().slice(0, 10)
        for (const item of forecastData.list) {
          const dayKey = new Date(item.dt * 1000).toISOString().slice(0, 10)
          if (dayKey === todayKey) continue
          const arr = groupedDays.get(dayKey) ?? []
          arr.push(item)
          groupedDays.set(dayKey, arr)
        }

        const dailyForecast: DailyForecast[] = Array.from(groupedDays.entries())
          .slice(0, 5)
          .map(([, items]) => {
            const midday = items[Math.floor(items.length / 2)] || items[0]
            const temps = items.map((i) => i.main.temp)
            return {
              date: new Date(midday.dt * 1000).toISOString(),
              temp: Math.round(midday.main.temp),
              tempMin: Math.round(Math.min(...temps)),
              tempMax: Math.round(Math.max(...temps)),
              icon: midday.weather[0].icon,
              description: midday.weather[0].description,
            }
          })

        const hourly: HourlyForecast[] = forecastData.list.slice(0, 8).map((item) => ({
          time: new Date(item.dt * 1000).toISOString(),
          temp: Math.round(item.main.temp),
          icon: item.weather[0].icon,
          description: item.weather[0].description,
        }))

        responseData = {
          city: weatherData.name,
          country: weatherData.sys.country,
          date: new Date(weatherData.dt * 1000).toISOString(),
          temp: weatherData.main.temp,
          feels_like: weatherData.main.feels_like,
          tempMin: weatherData.main.temp_min ?? weatherData.main.temp,
          tempMax: weatherData.main.temp_max ?? weatherData.main.temp,
          description: weatherData.weather[0].description,
          icon: weatherData.weather[0].icon,
          // Convert OpenWeatherMap metric m/s -> km/h
          windSpeed: Math.round(weatherData.wind.speed * 3.6),
          windDeg: weatherData.wind.deg ?? 0,
          humidity: weatherData.main.humidity,
          pressure: weatherData.main.pressure,
          visibility: weatherData.visibility,
          sunrise: weatherData.sys.sunrise ? new Date(weatherData.sys.sunrise * 1000).toISOString() : undefined,
          sunset: weatherData.sys.sunset ? new Date(weatherData.sys.sunset * 1000).toISOString() : undefined,
          coord: weatherData.coord,
          hourly,
          forecast: dailyForecast,
          _source: "openweathermap",
        }
      } catch (err) {
        console.warn("⚠️ OpenWeatherMap API unreachable, falling back to mock weather data:", err)
      }
    }

    // 3. Mock fallback when offline or key missing
    if (!responseData) {
      responseData = getMockWeatherData(city, lat, lon)
    }

    setCachedData(cacheKey, responseData)
    return NextResponse.json(responseData)
  } catch (error) {
    console.error("Error in weather API route:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch weather data",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    )
  }
}
