import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from "lucide-react"

interface WeatherIconProps {
  icon: string
  size?: number
  className?: string
  glow?: boolean
}

export default function WeatherIcon({
  icon,
  size = 24,
  className = "",
  glow = false,
}: WeatherIconProps) {
  const renderIcon = () => {
    switch (icon) {
      case "01d":
        return <Sun size={size} className={`text-amber-300 ${className}`} />
      case "01n":
        return <Moon size={size} className={`text-indigo-200 ${className}`} />
      case "02d":
        return <CloudSun size={size} className={`text-amber-200 ${className}`} />
      case "02n":
        return <CloudMoon size={size} className={`text-slate-200 ${className}`} />
      case "03d":
      case "03n":
      case "04d":
      case "04n":
        return <Cloud size={size} className={`text-slate-200 ${className}`} />
      case "09d":
      case "09n":
        return <CloudDrizzle size={size} className={`text-sky-300 ${className}`} />
      case "10d":
      case "10n":
        return <CloudRain size={size} className={`text-sky-400 ${className}`} />
      case "11d":
      case "11n":
        return <CloudLightning size={size} className={`text-violet-300 ${className}`} />
      case "13d":
      case "13n":
        return <CloudSnow size={size} className={`text-cyan-100 ${className}`} />
      case "50d":
      case "50n":
        return <CloudFog size={size} className={`text-teal-200 ${className}`} />
      default:
        return <Sun size={size} className={`text-amber-300 ${className}`} />
    }
  }

  if (!glow) {
    return renderIcon()
  }

  const glowColor =
    icon === "01d" || icon === "02d"
      ? "bg-amber-400/25"
      : icon.startsWith("11")
      ? "bg-violet-400/25"
      : icon.startsWith("09") || icon.startsWith("10")
      ? "bg-sky-400/25"
      : icon.startsWith("13")
      ? "bg-cyan-200/20"
      : "bg-indigo-300/20"

  return (
    <div className="relative inline-flex items-center justify-center">
      <div className={`absolute inset-0 rounded-full blur-2xl scale-125 ${glowColor}`} />
      <div className="relative">{renderIcon()}</div>
    </div>
  )
}
