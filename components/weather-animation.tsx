"use client"

import React, { useEffect, useState } from "react"
import { motion } from "framer-motion"

// Deterministic pseudo-random helper so SSR and re-renders never jump/mismatch
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

const RAIN_DROPS = Array.from({ length: 36 }, (_, i) => ({
  left: seeded(i, 1) * 100,
  duration: 0.75 + seeded(i, 2) * 0.5,
  delay: seeded(i, 3) * 2,
  opacity: 0.25 + seeded(i, 4) * 0.4,
}))

const SNOW_FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: seeded(i, 5) * 100,
  size: 3 + seeded(i, 6) * 4,
  opacity: 0.45 + seeded(i, 7) * 0.45,
  driftA: seeded(i, 8) * 16 - 8,
  driftB: seeded(i, 9) * 32 - 16,
  duration: 4 + seeded(i, 10) * 5,
  delay: seeded(i, 11) * 3,
}))

const CLOUD_PUFFS = Array.from({ length: 5 }, (_, i) => ({
  width: 180 + seeded(i, 12) * 200,
  height: 60 + seeded(i, 13) * 40,
  top: 8 + seeded(i, 14) * 42,
  opacity: 0.12 + seeded(i, 15) * 0.14,
  duration: 45 + seeded(i, 16) * 35,
  delay: seeded(i, 17) * 8,
}))

const MIST_BANDS = Array.from({ length: 6 }, (_, i) => ({
  width: 220 + seeded(i, 18) * 280,
  height: 70 + seeded(i, 19) * 80,
  top: 10 + seeded(i, 20) * 75,
  opacity: 0.12 + seeded(i, 21) * 0.15,
  duration: 60 + seeded(i, 22) * 35,
  delay: seeded(i, 23) * 10,
}))

const CLEAR_GLOWS = Array.from({ length: 8 }, (_, i) => ({
  size: 28 + seeded(i, 24) * 48,
  top: 8 + seeded(i, 25) * 65,
  left: 5 + seeded(i, 26) * 90,
  duration: 3.5 + seeded(i, 27) * 2.5,
  delay: seeded(i, 28) * 4,
}))

const RainAnimation = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {RAIN_DROPS.map((drop, i) => (
      <motion.div
        key={i}
        className="absolute w-0.5 h-6 bg-sky-300/60 rounded-full"
        style={{
          left: `${drop.left}%`,
          top: -24,
          opacity: drop.opacity,
        }}
        animate={{ y: ["0vh", "105vh"] }}
        transition={{
          duration: drop.duration,
          repeat: Infinity,
          delay: drop.delay,
          ease: "linear",
        }}
      />
    ))}
  </div>
)

const SnowAnimation = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {SNOW_FLAKES.map((flake, i) => (
      <motion.div
        key={i}
        className="absolute bg-white rounded-full"
        style={{
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          top: -16,
          opacity: flake.opacity,
        }}
        animate={{
          y: ["0vh", "105vh"],
          x: [flake.driftA, flake.driftB, flake.driftA],
        }}
        transition={{
          duration: flake.duration,
          repeat: Infinity,
          delay: flake.delay,
          ease: "linear",
        }}
      />
    ))}
  </div>
)

const CloudsAnimation = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {CLOUD_PUFFS.map((puff, i) => (
      <motion.div
        key={i}
        className="absolute bg-white rounded-full blur-2xl"
        style={{
          width: puff.width,
          height: puff.height,
          top: `${puff.top}%`,
          left: -320,
          opacity: puff.opacity,
        }}
        animate={{ x: ["-15vw", "115vw"] }}
        transition={{
          duration: puff.duration,
          repeat: Infinity,
          delay: puff.delay,
          ease: "linear",
        }}
      />
    ))}
  </div>
)

const ThunderstormAnimation = () => {
  const [flashActive, setFlashActive] = useState(false)

  useEffect(() => {
    let flashTimeout: ReturnType<typeof setTimeout> | undefined
    const interval = setInterval(() => {
      setFlashActive(true)
      flashTimeout = setTimeout(() => setFlashActive(false), 120)
    }, 4500)

    return () => {
      clearInterval(interval)
      if (flashTimeout) clearTimeout(flashTimeout)
    }
  }, [])

  return (
    <>
      <RainAnimation />
      <div
        className={`absolute inset-0 bg-violet-200/15 pointer-events-none z-0 transition-opacity duration-100 ${
          flashActive ? "opacity-100" : "opacity-0"
        }`}
      />
    </>
  )
}

const MistAnimation = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {MIST_BANDS.map((band, i) => (
      <motion.div
        key={i}
        className="absolute bg-teal-100 rounded-full blur-3xl"
        style={{
          width: band.width,
          height: band.height,
          top: `${band.top}%`,
          left: -400,
          opacity: band.opacity,
        }}
        animate={{ x: ["-25vw", "125vw"] }}
        transition={{
          duration: band.duration,
          repeat: Infinity,
          delay: band.delay,
          ease: "linear",
        }}
      />
    ))}
  </div>
)

const ClearAnimation = ({ isNight }: { isNight: boolean }) => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {CLEAR_GLOWS.map((orb, i) => (
      <motion.div
        key={i}
        className={`absolute rounded-full blur-2xl ${
          isNight ? "bg-indigo-300/20" : "bg-amber-200/20"
        }`}
        style={{
          width: orb.size,
          height: orb.size,
          top: `${orb.top}%`,
          left: `${orb.left}%`,
        }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.45, 0.2],
        }}
        transition={{
          duration: orb.duration,
          repeat: Infinity,
          delay: orb.delay,
          ease: "easeInOut",
        }}
      />
    ))}
  </div>
)

const WeatherAnimation = React.memo(function WeatherAnimation({ icon }: { icon: string }) {
  const iconPrefix = icon.slice(0, 2)
  const isNight = icon.endsWith("n")

  switch (iconPrefix) {
    case "01":
      return <ClearAnimation isNight={isNight} />
    case "02":
    case "03":
    case "04":
      return <CloudsAnimation />
    case "09":
    case "10":
      return <RainAnimation />
    case "11":
      return <ThunderstormAnimation />
    case "13":
      return <SnowAnimation />
    case "50":
      return <MistAnimation />
    default:
      return null
  }
})

export default WeatherAnimation
