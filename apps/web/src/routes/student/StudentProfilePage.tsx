import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Fingerprint, Clock3, UserRound, Activity } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Skeleton from '@/components/ui/Skeleton'
import { useAuthStore } from '@/stores/authStore'
import { useSessionPresenceStore } from '@/stores/sessionPresenceStore'
import { useSessionStore } from '@/stores/sessionStore'
import { findRegisteredUserRemote } from '@/lib/supabase/users'
import type { RegisteredUser } from '@/types'

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: 'short',
  })

const StudentProfilePage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const records = useSessionPresenceStore((state) => state.records)
  const sessions = useSessionStore((state) => state.sessions)
  const [profile, setProfile] = useState<RegisteredUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()

  useEffect(() => {
    let ignore = false
    const loadProfile = async () => {
      if (!user) return
      setLoading(true)
      setError(undefined)
      try {
        const data = await findRegisteredUserRemote(user.identifier)
        if (!ignore) {
          if (!data) {
            setError('Profil étudiant introuvable. Contactez un administrateur.')
            setProfile(null)
          } else {
            setProfile(data)
          }
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message)
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }
    loadProfile()
    return () => {
      ignore = true
    }
  }, [user])

  const userRecords = useMemo(() => {
    if (!user) return []
    return records.filter((record) => record.userId === user.identifier)
  }, [records, user])

  const sortedRecords = useMemo(
    () =>
      [...userRecords].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [userRecords],
  )

  const lastPresence = sortedRecords[0]
  const sessionsMap = useMemo(() => new Map(sessions.map((session) => [session.id, session])), [sessions])
  const lastPresenceSession = lastPresence ? sessionsMap.get(lastPresence.sessionId) : undefined
  const attendanceRate = sessions.length > 0 ? Math.min(100, Math.round((userRecords.length / sessions.length) * 100)) : null

  if (!user) {
    return (
      <section className="space-y-6">
        <Card title="Accès restreint" description="Connectez-vous en tant qu'étudiant pour voir votre profil.">
          <Button onClick={() => navigate('/auth/login')}>Aller à la connexion</Button>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/40">Profil étudiant</p>
          <h1 className="text-3xl font-semibold text-white">Mon identité numérique</h1>
          <p className="text-sm text-white/70">Coordonnées, sécurité biométrique et historique de présence.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate('/student')}>
            Retour au tableau de bord
          </Button>
        </div>
      </header>

      {error && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-60 w-full rounded-3xl" />
          <Skeleton className="h-60 w-full rounded-3xl" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Identité numérique" description="Données fournies lors de l'inscription.">
            <div className="space-y-4 text-sm text-white/80">
              <div className="flex items-center justify-between">
                <span className="text-white/60">Identifiant</span>
                <span className="font-medium text-white">{profile?.identifier ?? user.identifier}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Nom complet</span>
                <span className="font-medium text-white">{profile?.fullName ?? 'Non renseigné'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Centre</span>
                <span className="font-medium text-white">{profile?.center ?? 'Non renseigné'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Groupe</span>
                <span className="font-medium text-white">{profile?.group ?? 'Non renseigné'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Filière</span>
                <span className="font-medium text-white">{profile?.branch ?? 'Non renseigné'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Rôle</span>
                <Badge variant="neutral">{user.role}</Badge>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-white/60">Code PIN</span>
                  <span className="font-mono text-lg tracking-widest text-white">••••</span>
                </div>
                <p className="mt-1 text-xs text-white/50">Le PIN est masqué pour votre sécurité. Gardez-le en mémoire.</p>
              </div>
            </div>
          </Card>

          <Card title="Présence et conformité" description="Synchronisation GPS + biométrie obligatoire.">
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <ShieldCheck className="text-emerald-300" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Présences validées</p>
                  <p className="text-xs text-white/60">{userRecords.length} validations complètes</p>
                </div>
                <span className="ml-auto text-3xl font-semibold text-white">{userRecords.length}</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <Fingerprint className="text-brand-200" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Statut biométrique</p>
                  <p className="text-xs text-white/60">Empreinte locale requise pour chaque capture</p>
                </div>
                <Badge variant="success">Actif</Badge>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <Clock3 className="text-sky-200" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Dernière présence</p>
                  <p className="text-xs text-white/60">
                    {lastPresence ? formatDateTime(lastPresence.timestamp) : 'Aucune donnée récente'}
                  </p>
                </div>
                {lastPresenceSession && (
                  <span className="text-xs uppercase tracking-[0.2em] text-white/50">{lastPresenceSession.course_code}</span>
                )}
              </div>
              {attendanceRate !== null && (
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.3em] text-white/40">Taux de présence</p>
                  <p className="text-4xl font-semibold text-white">{attendanceRate}%</p>
                  <p className="text-xs text-white/60">Basé sur les sessions enregistrées dans ClassPresence.</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <Card title="Historique des présences" description="Synchronisation GPS et biométrique horodatée.">
        {sortedRecords.length === 0 ? (
          <p className="text-sm text-white/70">Aucune présence validée pour le moment.</p>
        ) : (
          <ol className="space-y-3">
            {sortedRecords.slice(0, 6).map((record) => {
              const session = sessionsMap.get(record.sessionId)
              return (
                <li
                  key={`${record.sessionId}-${record.timestamp}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/5 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {session?.course_code ?? 'Session'} · {session?.title ?? record.sessionId}
                    </p>
                    <p className="text-xs text-white/60">{formatDateTime(record.timestamp)}</p>
                  </div>
                  <Badge variant="success">Validé</Badge>
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      <Card title="Actions rapides">
        <div className="grid gap-3 md:grid-cols-2">
          <Button variant="secondary" icon={<UserRound size={16} />} onClick={() => navigate('/student/profile')}>
            Rafraîchir mon profil
          </Button>
          <Button variant="outline" icon={<Activity size={16} />} onClick={() => navigate('/student')}>
            Ouvrir les sessions
          </Button>
        </div>
      </Card>
    </section>
  )
}

export default StudentProfilePage
