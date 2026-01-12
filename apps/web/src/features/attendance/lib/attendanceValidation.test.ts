import { describe, expect, it } from 'vitest'
import { distanceBetween, validateCalibration } from './attendanceValidation'

const campus = { latitude: 48.8566, longitude: 2.3522 }

describe('distanceBetween', () => {
  it('returns zero for same point', () => {
    expect(distanceBetween(campus, campus)).toBe(0)
  })

  it('computes realistic distances', () => {
    const point = { latitude: 48.8584, longitude: 2.2945 }
    const distance = distanceBetween(campus, point)
    expect(distance).toBeGreaterThan(0)
    expect(distance).toBeLessThan(10000)
  })
})

describe('validateCalibration', () => {
  it('detects when user is inside perimeter', () => {
    const result = validateCalibration({ ...campus, accuracy: 10 }, { campusPoint: campus, radiusMeters: 300 })
    expect(result.withinPerimeter).toBe(true)
    expect(result.accuracyOk).toBe(true)
    expect(result.distanceMeters).toBe(0)
  })

  it('flags when outside radius', () => {
    const result = validateCalibration({ latitude: 48.9, longitude: 2.5, accuracy: 10 }, { campusPoint: campus, radiusMeters: 100 })
    expect(result.withinPerimeter).toBe(false)
    expect(result.distanceMeters).toBeGreaterThan(0)
  })

  it('relaxes accuracy when inside perimeter', () => {
    const result = validateCalibration(
      { ...campus, accuracy: 90 },
      { campusPoint: campus, radiusMeters: 200, minAccuracy: 30, accuracyRelaxFactor: 4 },
    )
    expect(result.withinPerimeter).toBe(true)
    expect(result.accuracyOk).toBe(true)
  })
})
