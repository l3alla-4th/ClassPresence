import type { GeoPoint } from '@/lib/native/location'

export interface CalibrationResult {
  withinPerimeter: boolean
  accuracyOk: boolean
  distanceMeters: number
  message?: string
}

interface CalibrationOptions {
  campusPoint: GeoPoint
  radiusMeters?: number
  minAccuracy?: number
  accuracyRelaxFactor?: number
}

export function validateCalibration(point: GeoPoint, options: CalibrationOptions): CalibrationResult {
  const radius = options.radiusMeters ?? 100
  const minAccuracy = options.minAccuracy ?? 50
  const accuracyRelaxFactor = Math.max(1, options.accuracyRelaxFactor ?? 1)

  const distanceMeters = distanceBetween(point, options.campusPoint)
  const withinPerimeter = distanceMeters <= radius
  const accuracyThreshold = withinPerimeter ? minAccuracy * accuracyRelaxFactor : minAccuracy
  const accuracyOk = (point.accuracy ?? minAccuracy) <= accuracyThreshold

  const message = withinPerimeter
    ? accuracyOk
      ? 'Calibrage réussi'
      : 'GPS imprécis, restez immobile'
    : 'Hors zone autorisée'

  return { withinPerimeter, accuracyOk, distanceMeters, message }
}

export function distanceBetween(a: GeoPoint, b: GeoPoint) {
  const earthRadius = 6371e3
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)

  const haversine =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)
  const c = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  return earthRadius * c
}

function toRad(value: number) {
  return (value * Math.PI) / 180
}
