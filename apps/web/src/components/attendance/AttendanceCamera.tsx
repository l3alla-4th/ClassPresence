import { MapPin, Fingerprint, ShieldCheck, Info } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { useAttendanceCapture } from '@/features/attendance/hooks/useAttendanceCapture'
import type { SessionAnchor } from '@/types'

interface AttendanceCameraProps {
  sessionId: string
  userId: string
  sessionTitle?: string
  sessionStart?: string
  sessionEnd?: string
  anchor?: SessionAnchor
  disabled?: boolean
  disabledReason?: string
}

const AttendanceCamera = ({
  sessionId,
  userId,
  sessionTitle,
  sessionStart,
  sessionEnd,
  anchor,
  disabled,
  disabledReason,
}: AttendanceCameraProps) => {
  const {
    ensureCalibration,
    markPresence,
    registerBiometry,
    isCalibrated,
    gpsMessage,
    loading,
    loadingAction,
    gpsActiveRatio,
    gpsRequirementRatio,
  } = useAttendanceCapture(
    sessionId,
    anchor,
    { start: sessionStart, end: sessionEnd },
  )

  const progressPercent = typeof gpsActiveRatio === 'number' ? Math.round(gpsActiveRatio * 100) : null
  const requirementPercent = Math.round((gpsRequirementRatio ?? 0) * 100)
  const progressMet = progressPercent !== null && progressPercent >= requirementPercent

  return (
    <Card
      title="Validation de présence"
      description="GPS obligatoire + empreinte biométrique locale"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3 text-sm text-white/70">
          <Badge variant={isCalibrated ? 'success' : 'warning'}>
            {isCalibrated ? 'Zone validée' : 'Calibration requise'}
          </Badge>
          {gpsMessage && <span className="text-white/60">{gpsMessage}</span>}
        </div>
        {progressPercent !== null && (
          <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-white/70">
            <div className="flex items-center justify-between">
              <span>GPS actif</span>
              <span className={progressMet ? 'text-emerald-200' : 'text-amber-200'}>
                {progressPercent}% / objectif {requirementPercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                className={`h-2 rounded-full ${progressMet ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>
          </div>
        )}
        {sessionTitle && (
          <p className="text-sm text-white/80">
            Session sélectionnée: <span className="font-semibold text-white">{sessionTitle}</span>
          </p>
        )}
        {disabled && disabledReason && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-950/40 p-3 text-sm text-amber-200">
            <Info size={16} />
            <span>{disabledReason}</span>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Button
            icon={<MapPin size={16} />}
            variant="secondary"
            onClick={ensureCalibration}
            loading={loadingAction === 'gps'}
            disabled={loading || !!disabled}
          >
            Tester le GPS
          </Button>
          <Button
            icon={<Fingerprint size={16} />}
            onClick={() => markPresence(sessionId, userId)}
            loading={loadingAction === 'presence'}
            disabled={loading || !isCalibrated || !!disabled}
          >
            Valider la présence
          </Button>
          <Button
            icon={<ShieldCheck size={16} />}
            variant="outline"
            onClick={() => registerBiometry(userId)}
            loading={loadingAction === 'register'}
            disabled={loading || !!disabled}
          >
            Préparer l'empreinte
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default AttendanceCamera
