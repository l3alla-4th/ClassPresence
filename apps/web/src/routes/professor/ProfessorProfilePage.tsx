import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Skeleton from '@/components/ui/Skeleton'
import { useAuthStore } from '@/stores/authStore'
import { useSessionStore } from '@/stores/sessionStore'
import { findRegisteredUserRemote } from '@/lib/supabase/users'
import type { RegisteredUser } from '@/types'

const formatTimeRange = (start: string, end: string) =>
  `${new Date(start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} → ${new Date(end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`

const ProfessorProfilePage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const sessions = useSessionStore((state) => state.sessions)
  const [profile, setProfile] = useState<RegisteredUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!user) return
      setLoading(true)
      setError(undefined)
      try {
        const data = await findRegisteredUserRemote(user.identifier)
        if (!cancelled) {
          setProfile(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user])

  const upcomingSessions = useMemo(
    () => sessions.filter((session) => session.status !== 'closed').slice(0, 3),
    [sessions],
  )

  if (!user) {
    return (
      <section className="space-y-6">
        <Card title="Accès limité" description="Connectez-vous en tant que professeur pour voir votre profil.">
          <Button onClick={() => navigate('/auth/login')}>Se connecter</Button>
        </Card>
      </section>
    )
  }

  return (
    <section className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/40">Profil professeur</p>
          <h1 className="text-3xl font-semibold text-white">Identité pédagogique</h1>
          <p className="text-sm text-white/70">Informations administratives et prochaines sessions.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate('/professor')}>
            Retour à la console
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
          <Card title="Identité" description="Données synchronisées avec l'administration.">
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
                <span className="text-white/60">Filière</span>
                <span className="font-medium text-white">{profile?.branch ?? 'Non renseigné'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Rôle</span>
                <Badge variant="neutral">{user.role}</Badge>
              </div>
            </div>
          </Card>

          <Card title="Sécurité" description="Statuts de validation pour l'ouverture des sessions.">
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <ShieldCheck className="text-emerald-300" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Validation biométrique exigée</p>
                  <p className="text-xs text-white/60">Empreinte locale requise avant lancement.</p>
                </div>
                <Badge variant="success">Configurée</Badge>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <MapPin className="text-sky-200" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Point GPS partagé</p>
                  <p className="text-xs text-white/60">La session reste verrouillée sans point d'ancrage.</p>
                </div>
                <Badge variant="secondary">Requis</Badge>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <ClipboardList className="text-brand-200" size={20} />
                <div>
                  <p className="text-sm font-medium text-white">Code professeur</p>
                  <p className="text-xs text-white/60">Rappel: code renouvelé toutes les 30 minutes.</p>
                </div>
                <Badge variant="outline">Rotatif</Badge>
              </div>
            </div>
          </Card>
        </div>
      )}

      <Card title="Sessions ouvertes / programmées" description="Les 3 prochaines sessions que vous pilotez.">
        {upcomingSessions.length === 0 ? (
          <p className="text-sm text-white/70">Aucune session planifiée. Utilisez la console professeur pour en créer une.</p>
        ) : (
          <ol className="space-y-3">
            {upcomingSessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {session.course_code} · {session.title ?? 'Session'}
                  </p>
                  <p className="text-xs text-white/60">{formatTimeRange(session.start, session.end)} · Salle {session.room}</p>
                </div>
                <Badge variant={session.status === 'live' ? 'success' : 'neutral'}>
                  {session.status === 'live' ? 'En cours' : 'Planifiée'}
                </Badge>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card title="Actions rapides">
        <div className="grid gap-3 md:grid-cols-2">
          <Button variant="secondary" icon={<UserRound size={16} />} onClick={() => navigate('/professor/profile')}>
            Rafraîchir mon profil
          </Button>
          <Button variant="outline" onClick={() => navigate('/professor')}>
            Ouvrir la console
          </Button>
        </div>
      </Card>
    </section>
  )
}

export default ProfessorProfilePage
