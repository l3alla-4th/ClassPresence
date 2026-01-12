import { useEffect, useMemo, useState } from 'react'
import { getBestEffortPosition } from '@/lib/native/location'
import { successHaptic } from '@/lib/native/haptics'
import { validateCalibration } from '@/features/attendance/lib/attendanceValidation'
import { toast } from 'sonner'
import { ensureFingerprintEnrollment } from '@/lib/native/biometrics'
import { isSessionLive } from '@/stores/sessionStore'
import { recordSessionPresence } from '@/stores/sessionPresenceStore'
import type { SessionAnchor } from '@/types'

const DEFAULT_RADIUS = 150
const CALIBRATION_MIN_ACCURACY = 40
const CALIBRATION_RELAX_FACTOR = 2.5
const CALIBRATION_MAX_WAIT = 15000
const BIOMETRIC_CACHE_WINDOW_MS = 2 * 60 * 1000

const GPS_REQUIRED_RATIO = 0.7
const GPS_PROGRESS_REFRESH_MS = 5000

type LoadingAction = 'gps' | 'presence' | 'register' | undefined

const describeLocationError = (error: unknown) => {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as GeolocationPositionError).code
    if (code === 1) return 'Autorisation GPS refusée (activez la localisation).'
    if (code === 2) return "Signal GPS indisponible, rapprochez-vous d'une fenêtre."
    if (code === 3) return 'La mesure GPS a expiré. Restez immobile et relancez.'
  }
  return (error as Error)?.message ?? 'Erreur GPS inconnue'
}

const formatCalibrationMessage = (
  baseMessage: string | undefined,
  distanceMeters: number,
  accuracy?: number,
) => {
  const distanceText = `${Math.round(distanceMeters)} m`
  const accuracyText = typeof accuracy === 'number' ? `${Math.round(accuracy)} m` : 'n/c'
  return `${baseMessage ?? 'Mesure GPS capturée'} - distance ${distanceText} | précision ${accuracyText}`
}

interface SessionWindow {
  start?: string
  end?: string
}

export function useAttendanceCapture(sessionId?: string, anchor?: SessionAnchor, sessionWindow?: SessionWindow) {
  const [isCalibrated, setIsCalibrated] = useState(false)
  const [gpsMessage, setGpsMessage] = useState<string>()
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(undefined)
  const [gpsActiveStartedAt, setGpsActiveStartedAt] = useState<number | null>(null)
  const [gpsActiveAccumulatedMs, setGpsActiveAccumulatedMs] = useState(0)
  const [gpsTicker, setGpsTicker] = useState(Date.now())
  const [lastBiometricCheckAt, setLastBiometricCheckAt] = useState<number | null>(null)
  const loading = Boolean(loadingAction)

  const hasFreshBiometricValidation = () => {
    if (!lastBiometricCheckAt) return false
    return Date.now() - lastBiometricCheckAt <= BIOMETRIC_CACHE_WINDOW_MS
  }

  useEffect(() => {
    setIsCalibrated(false)
    setGpsMessage(undefined)
    setGpsActiveStartedAt(null)
    setGpsActiveAccumulatedMs(0)
    setLastBiometricCheckAt(null)
  }, [sessionId, anchor?.latitude, anchor?.longitude])

  useEffect(() => {
    if (!gpsActiveStartedAt || typeof window === 'undefined') return
    setGpsTicker(Date.now())
    const intervalId = window.setInterval(() => setGpsTicker(Date.now()), GPS_PROGRESS_REFRESH_MS)
    return () => window.clearInterval(intervalId)
  }, [gpsActiveStartedAt])

  const sessionDurationMs = useMemo(() => {
    if (!sessionWindow?.start || !sessionWindow?.end) return null
    const start = new Date(sessionWindow.start).getTime()
    const end = new Date(sessionWindow.end).getTime()
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
    return end - start
  }, [sessionWindow?.start, sessionWindow?.end])

  const gpsActiveMs = useMemo(() => {
    let total = gpsActiveAccumulatedMs
    if (gpsActiveStartedAt) {
      total += Math.max(0, gpsTicker - gpsActiveStartedAt)
    }
    return total
  }, [gpsActiveAccumulatedMs, gpsActiveStartedAt, gpsTicker])

  const gpsActiveRatio = sessionDurationMs && sessionDurationMs > 0 ? Math.min(1, gpsActiveMs / sessionDurationMs) : null
  const gpsRequirementRatio = GPS_REQUIRED_RATIO

  const ensureCalibration = async () => {
    if (!sessionId) {
      toast.warning('Sélectionnez une session active avant de lancer le GPS.')
      return
    }
    if (!anchor) {
      toast.error('Localisation du professeur indisponible', {
        description: 'Lancez la session depuis la salle pour partager votre position.',
      })
      return
    }
    setLoadingAction('gps')
    try {
      const position = await getBestEffortPosition({
        minAccuracy: CALIBRATION_MIN_ACCURACY,
        maxWaitMs: CALIBRATION_MAX_WAIT,
      })
      const validation = validateCalibration(position, {
        campusPoint: anchor,
        radiusMeters: DEFAULT_RADIUS,
        minAccuracy: CALIBRATION_MIN_ACCURACY,
        accuracyRelaxFactor: CALIBRATION_RELAX_FACTOR,
      })
      setGpsMessage(formatCalibrationMessage(validation.message, validation.distanceMeters, position.accuracy))
      const calibrationValid = validation.withinPerimeter && validation.accuracyOk
      if (calibrationValid) {
        const now = Date.now()
        setGpsActiveAccumulatedMs((prev) => {
          if (!gpsActiveStartedAt) return prev
          return prev + Math.max(0, now - gpsActiveStartedAt)
        })
        setGpsActiveStartedAt(now)
      } else {
        setGpsActiveStartedAt(null)
      }
      setIsCalibrated(calibrationValid)
    } catch (error) {
      toast.error('GPS indisponible', { description: describeLocationError(error) })
    } finally {
      setLoadingAction(undefined)
    }
  }

  const markPresence = async (sessionId: string, userId: string) => {
    if (!isCalibrated) {
      toast.warning('Veuillez calibrer votre position avant la capture')
      return
    }
    if (!sessionId || !isSessionLive(sessionId)) {
      toast.error('Session non ouverte', { description: 'Attendez que votre enseignant lance la session.' })
      return
    }
    if (!sessionDurationMs || sessionDurationMs <= 0) {
      toast.error('Durée de session inconnue', {
        description: 'Impossible de vérifier la règle des 70 % de présence.',
      })
      return
    }

    const latestActiveMs = gpsActiveAccumulatedMs + (gpsActiveStartedAt ? Date.now() - gpsActiveStartedAt : 0)
    const requiredActiveMs = sessionDurationMs * GPS_REQUIRED_RATIO
    if (latestActiveMs < requiredActiveMs) {
      const missingMs = requiredActiveMs - latestActiveMs
      const missingMinutes = Math.max(1, Math.ceil(missingMs / 60000))
      toast.warning('Maintenez la localisation encore un peu', {
        description: `Encore ${missingMinutes} min à rester dans la zone pour atteindre ${Math.round(GPS_REQUIRED_RATIO * 100)} % de la session.`,
      })
      return
    }

    setLoadingAction('presence')
    try {
      if (!hasFreshBiometricValidation()) {
        toast.loading('Déverrouillage biométrique…', { id: 'fingerprint' })
        await ensureFingerprintEnrollment(userId)
        setLastBiometricCheckAt(Date.now())
        toast.success('Authentification biométrique validée', { id: 'fingerprint' })
      } else {
        toast.success('Empreinte récemment confirmée', { id: 'fingerprint' })
      }
      await recordSessionPresence({ sessionId, userId, gpsValidated: true, biometricValidated: true })
      successHaptic()
      toast.success('Présence enregistrée', {
        description: 'GPS + empreinte validés',
      })
      toast.info('Transmettre la présence', {
        id: 'presence-upload',
        duration: 2000,
        description: 'Synchronisation en arrière-plan…',
      })
    } catch (error) {
      toast.error('Capture impossible', { description: (error as Error).message })
      throw error
    } finally {
      setLoadingAction(undefined)
    }
  }

  const registerBiometry = async (userId: string) => {
    setLoadingAction('register')
    try {
      toast.loading('Enregistrement biométrique…', { id: 'fingerprint-register' })
      await ensureFingerprintEnrollment(userId)
      setLastBiometricCheckAt(Date.now())
      toast.success('Empreinte prête pour les présences', { id: 'fingerprint-register' })
    } catch (error) {
      toast.error("Impossible d'enregistrer la biométrie", { description: (error as Error).message })
    } finally {
      setLoadingAction(undefined)
    }
  }

  return {
    ensureCalibration,
    markPresence,
    registerBiometry,
    isCalibrated,
    gpsMessage,
    loading,
    loadingAction,
    gpsActiveRatio,
    gpsRequirementRatio,
  }
}
