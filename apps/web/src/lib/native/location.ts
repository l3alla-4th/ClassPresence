import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'

export interface GeoPoint {
  latitude: number
  longitude: number
  accuracy?: number
}

interface BestEffortPositionOptions {
  minAccuracy?: number
  maxWaitMs?: number
}

const DEFAULT_ACCURACY_TARGET = 40
const DEFAULT_MAX_WAIT = 15000

export async function getCurrentPosition(): Promise<GeoPoint> {
  if (Capacitor.isNativePlatform() && Geolocation) {
    const { coords } = await Geolocation.getCurrentPosition()
    return coords
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation non supportée')
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) => reject(error),
      { enableHighAccuracy: true, timeout: DEFAULT_MAX_WAIT, maximumAge: 0 },
    )
  })
}

export async function getBestEffortPosition(
  options: BestEffortPositionOptions = {},
): Promise<GeoPoint> {
  const { minAccuracy = DEFAULT_ACCURACY_TARGET, maxWaitMs = DEFAULT_MAX_WAIT } = options

  if (Capacitor.isNativePlatform() && Geolocation) {
    const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: maxWaitMs })
    return coords
  }

  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation non supportée')
  }

  const geolocation = navigator.geolocation

  return new Promise((resolve, reject) => {
    let settled = false
    let bestSample: GeolocationCoordinates | null = null

    const cleanup = () => {
      geolocation.clearWatch(watchId)
      window.clearTimeout(timeoutId)
    }

    const resolveWithBest = () => {
      settled = true
      cleanup()
      if (bestSample) {
        resolve({
          latitude: bestSample.latitude,
          longitude: bestSample.longitude,
          accuracy: bestSample.accuracy ?? undefined,
        })
      } else {
        reject(new Error("Impossible d'obtenir un signal GPS stable. Réessayez près d'une fenêtre."))
      }
    }

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        resolveWithBest()
      }
    }, maxWaitMs)

    const watchId = geolocation.watchPosition(
      (position) => {
        const accuracy = position.coords.accuracy ?? minAccuracy
        if (!bestSample || accuracy < (bestSample.accuracy ?? Number.POSITIVE_INFINITY)) {
          bestSample = position.coords
        }
        if (accuracy <= minAccuracy && !settled) {
          settled = true
          cleanup()
          resolve(position.coords)
        }
      },
      (error) => {
        if (settled) return
        settled = true
        cleanup()
        reject(error)
      },
      { enableHighAccuracy: true, maximumAge: 0 },
    )
  })
}

export function isInsideRadius(point: GeoPoint, target: GeoPoint, radiusMeters = 100) {
  const earthRadius = 6371e3
  const dLat = toRad(target.latitude - point.latitude)
  const dLon = toRad(target.longitude - point.longitude)
  const lat1 = toRad(point.latitude)
  const lat2 = toRad(target.latitude)

  const a = Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = earthRadius * c
  return distance <= radiusMeters
}

function toRad(value: number) {
  return (value * Math.PI) / 180
}
