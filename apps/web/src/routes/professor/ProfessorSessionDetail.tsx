import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock3, MapPin, XCircle } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { useSessionStore } from '@/stores/sessionStore'
import { useSessionPresenceStore } from '@/stores/sessionPresenceStore'
import type { RegisteredUser } from '@/types'
import { fetchRegisteredUsersRemote } from '@/lib/supabase/users'

const formatRange = (start: string, end: string) => {
  const formatter = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return `${formatter.format(new Date(start))} -> ${formatter.format(new Date(end))}`
}

const ProfessorSessionDetail = () => {
  const navigate = useNavigate()
  const { sessionId = '' } = useParams<{ sessionId: string }>()
  const session = useSessionStore((state) => state.sessions.find((item) => item.id === sessionId))
  const endSession = useSessionStore((state) => state.endSession)
  const presenceRecords = useSessionPresenceStore((state) => state.records)
  const [registeredStudents, setRegisteredStudents] = useState<RegisteredUser[]>([])

  useEffect(() => {
    let active = true
    const loadUsers = async () => {
      try {
        const data = await fetchRegisteredUsersRemote()
        if (active) {
          setRegisteredStudents(data)
        }
      } catch (error) {
        console.error('Unable to load user directory', error)
      }
    }
    loadUsers()
    return () => {
      active = false
    }
  }, [])

  const sessionPresence = useMemo(
    () => presenceRecords.filter((record) => record.sessionId === sessionId),
    [presenceRecords, sessionId]
  )

  const annotatedPresence = useMemo(() => {
    return sessionPresence.map((record) => {
      const student = registeredStudents.find((user) => user.identifier === record.userId)
      return {
        ...record,
        displayName: student?.fullName ?? student?.identifier ?? record.userId,
      }
    })
  }, [sessionPresence, registeredStudents])

  const fullyValidated = useMemo(
    () => annotatedPresence.filter((record) => record.fullyValidated),
    [annotatedPresence]
  )

  if (!session) {
    return (
      <section className="space-y-6">
        <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => navigate('/professor')}>
          Retour aux sessions
        </Button>
        <Card title="Session introuvable" description="Vérifiez le lien ou relancez la session depuis le tableau principal." />
      </section>
    )
  }

  const handleEndSession = async () => {
    await endSession(session.id)
    navigate('/professor')
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => navigate('/professor')}>
          Retour aux sessions
        </Button>
        {session.status === 'live' && (
          <Button variant="secondary" onClick={handleEndSession}>
            Terminer la session
          </Button>
        )}
      </div>

      <Card title={session.title ?? 'Session en cours'} description="Synthèse en direct de votre séance">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.4em] text-white/50">Cours</p>
            <p className="text-lg font-semibold text-white">{session.course_code}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="flex items-center gap-2 text-sm text-white/70">
              <Clock3 size={16} className="text-brand-200" /> Horaire
            </p>
            <p className="text-lg font-semibold text-white">{formatRange(session.start, session.end)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="flex items-center gap-2 text-sm text-white/70">
              <MapPin size={16} className="text-brand-200" /> Salle
            </p>
            <p className="text-lg font-semibold text-white">{session.room}</p>
          </div>
        </div>
      </Card>

      <Card
        title="Présences validées"
        description="Liste des étudiants ayant franchi les contrôles GPS + biométrie"
      >
        {fullyValidated.length === 0 ? (
          <p className="text-sm text-white/70">
            Aucun étudiant n'a encore terminé les contrôles. Les présences apparaîtront automatiquement après
            validation GPS et biométrique.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm text-white">
              <thead className="text-xs uppercase tracking-[0.3em] text-white/40">
                <tr>
                  <th className="pb-3">Étudiant</th>
                  <th className="pb-3">Identifiant</th>
                  <th className="pb-3">Horodatage</th>
                  <th className="pb-3">GPS</th>
                  <th className="pb-3">Biométrie</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {fullyValidated.map((record) => (
                  <tr key={record.userId}>
                    <td className="py-3 font-semibold">{record.displayName}</td>
                    <td className="py-3 text-white/70">{record.userId}</td>
                    <td className="py-3 text-white/70">
                      {new Date(record.timestamp).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-3">
                      <Badge variant={record.gpsValidated ? 'success' : 'warning'}>
                        {record.gpsValidated ? (
                          <span className="flex items-center gap-2"><CheckCircle2 size={14} /> Validé</span>
                        ) : (
                          <span className="flex items-center gap-2"><XCircle size={14} /> En attente</span>
                        )}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <Badge variant={record.biometricValidated ? 'success' : 'warning'}>
                        {record.biometricValidated ? (
                          <span className="flex items-center gap-2"><CheckCircle2 size={14} /> Validé</span>
                        ) : (
                          <span className="flex items-center gap-2"><XCircle size={14} /> En attente</span>
                        )}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {annotatedPresence.length > fullyValidated.length && (
          <p className="mt-4 text-xs text-amber-200">
            {annotatedPresence.length - fullyValidated.length} étudiant(s) sont encore en attente de validation
            complète. Ils apparaîtront ici dès que biométrie et GPS seront confirmés.
          </p>
        )}
      </Card>
    </section>
  )
}

export default ProfessorSessionDetail
