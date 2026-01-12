import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import Card from '@/components/ui/Card'
import AttendanceCamera from '@/components/attendance/AttendanceCamera'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { useSessionStore } from '@/stores/sessionStore'
import { useAuthStore } from '@/stores/authStore'

const StudentModule = () => {
  const navigate = useNavigate()
  const sessions = useSessionStore((state) => state.sessions)
  const authUser = useAuthStore((state) => state.user)
  const liveSessions = useMemo(() => sessions.filter((session) => session.status === 'live'), [sessions])
  const upcomingSessions = useMemo(
    () => sessions.filter((session) => session.status === 'scheduled').slice(0, 2),
    [sessions]
  )
  const [selectedSessionId, setSelectedSessionId] = useState<string>('')
  const normalizedSelection = useMemo(
    () => (liveSessions.some((session) => session.id === selectedSessionId) ? selectedSessionId : ''),
    [liveSessions, selectedSessionId]
  )

  const activeSession = useMemo(
    () => liveSessions.find((session) => session.id === normalizedSelection) ?? null,
    [liveSessions, normalizedSelection]
  )
  const attendanceDisabledReason = useMemo(() => {
    if (!authUser) {
      return 'Session invalide: reconnectez-vous pour valider votre présence.'
    }
    if (liveSessions.length === 0) {
      return "Patientez: le professeur doit ouvrir la session avant de pouvoir pointer."
    }
    if (!activeSession) {
      return 'Sélectionnez la session lancée par votre enseignant avant de vérifier GPS et biométrie.'
    }
    if (activeSession && !activeSession.anchor) {
      return 'En attente de la géolocalisation partagée par votre enseignant.'
    }
    return undefined
  }, [authUser, liveSessions.length, activeSession])

  return (
    <section className="space-y-8">
      <Card className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 text-sm text-white/70">
          <span className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <UserRound size={20} />
          </span>
          <div>
            <p className="text-base font-semibold text-white">Profil étudiant</p>
            <p>Consultez vos informations personnelles, votre code PIN et votre historique.</p>
          </div>
        </div>
        <Button
          variant="outline"
          icon={<UserRound size={16} />}
          className="self-start md:self-auto"
          onClick={() => navigate('/student/profile')}
        >
          Gérer mon profil
        </Button>
      </Card>

      <Card
        title="Sessions ouvertes"
        description="Impossible de pointer tant que l'enseignant n'a pas lancé la session."
      >
        {liveSessions.length === 0 ? (
          <p className="text-sm text-white/70">
            Aucune séance n'est encore ouverte. Vous recevrez une notification dès que votre enseignant démarrera
            la session.
          </p>
        ) : (
          <div className="space-y-4">
            {liveSessions.length > 0 && (
              <label className="flex flex-col gap-2 text-sm text-white/80">
                Choisissez la session ouverte par votre enseignant
                <select
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white focus:border-brand-400 focus:outline-none"
                  value={normalizedSelection}
                  onChange={(event) => setSelectedSessionId(event.target.value)}
                >
                  <option value="" className="text-zinc-900">
                    Sélectionner une session
                  </option>
                  {liveSessions.map((session) => (
                    <option key={session.id} value={session.id} className="text-zinc-900">
                      {session.course_code} · {session.title ?? 'Session'}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {activeSession && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-white/50">{activeSession.course_code}</p>
                  <p className="text-lg font-semibold text-white">{activeSession.title ?? 'Session en cours'}</p>
                  <p className="text-sm text-white/70">
                    Salle {activeSession.room} · {new Date(activeSession.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    {' -> '}
                    {new Date(activeSession.end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <Badge variant="success">Session ouverte</Badge>
              </div>
            )}
          </div>
        )}

        {upcomingSessions.length > 0 && (
          <div className="mt-6 space-y-3">
            <p className="text-xs uppercase tracking-[0.4em] text-white/40">À venir</p>
            {upcomingSessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 px-4 py-3 text-sm text-white/70">
                <span>
                  {session.course_code} · {session.title ?? 'Session'}
                </span>
                <span>{new Date(session.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <AttendanceCamera
        sessionId={activeSession?.id ?? 'session-unavailable'}
        sessionTitle={activeSession ? `${activeSession.course_code} · ${activeSession.title ?? 'Session'}` : undefined}
        sessionStart={activeSession?.start}
        sessionEnd={activeSession?.end}
        anchor={activeSession?.anchor}
        userId={authUser?.identifier ?? 'anonymous-student'}
        disabled={!authUser || !activeSession || !activeSession.anchor}
        disabledReason={attendanceDisabledReason}
      />
    </section>
  )
}

export default StudentModule
