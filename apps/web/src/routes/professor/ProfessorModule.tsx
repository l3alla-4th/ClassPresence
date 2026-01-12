import { useNavigate } from 'react-router-dom'
import { useMemo, useState, type FormEvent } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Eye, PlusCircle, PlayCircle, Square, CalendarClock, Trash2 } from 'lucide-react'
import { useSessionStore, type SessionState } from '@/stores/sessionStore'
import { getCurrentPosition } from '@/lib/native/location'
import { toast } from 'sonner'
import Input from '@/components/ui/Input'

const toLocalDateTimeInputValue = (iso: string) => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60000)
  return local.toISOString().slice(0, 16)
}

const parseDateTimeLocalValue = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const statusCopy: Record<SessionState['status'], { label: string; variant: 'neutral' | 'success' | 'outline' }> = {
  scheduled: { label: 'Planifiée', variant: 'neutral' },
  live: { label: 'En cours', variant: 'success' },
  closed: { label: 'Clôturée', variant: 'outline' },
}

const ProfessorModule = () => {
  const sessions = useSessionStore((state) => state.sessions)
  const startSession = useSessionStore((state) => state.startSession)
  const endSession = useSessionStore((state) => state.endSession)
  const addSession = useSessionStore((state) => state.addSession)
  const deleteSessionEntry = useSessionStore((state) => state.deleteSession)
  const rescheduleSessionEntry = useSessionStore((state) => state.rescheduleSession)
  const navigate = useNavigate()
  const [launchingSessionId, setLaunchingSessionId] = useState<string | null>(null)
  const [quickFormOpen, setQuickFormOpen] = useState(false)
  const [scheduleFormOpen, setScheduleFormOpen] = useState(false)
  const [quickSubmitting, setQuickSubmitting] = useState(false)
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false)
  const [quickForm, setQuickForm] = useState({ course_code: '', title: '', room: '', duration: '60' })
  const [scheduleForm, setScheduleForm] = useState({
    course_code: '',
    title: '',
    room: '',
    start: '',
    end: '',
  })
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null)
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null)
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false)
  const [rescheduleForm, setRescheduleForm] = useState({ start: '', end: '' })

  const quickFormDisabled = useMemo(
    () => !quickForm.course_code || !quickForm.title || !quickForm.room || Number(quickForm.duration) <= 0,
    [quickForm]
  )

  const scheduleFormDisabled = useMemo(
    () =>
      !scheduleForm.course_code ||
      !scheduleForm.title ||
      !scheduleForm.room ||
      !scheduleForm.start ||
      !scheduleForm.end,
    [scheduleForm]
  )

  const handleLaunch = async (sessionId: string) => {
    const toastId = toast.loading('Localisation du professeur…')
    setLaunchingSessionId(sessionId)
    try {
      const coords = await getCurrentPosition()
      await startSession(sessionId, { latitude: coords.latitude, longitude: coords.longitude })
      toast.success('Session lancée avec point GPS', { id: toastId })
      navigate(`/professor/session/${sessionId}`)
    } catch (error) {
      toast.error('Impossible de lancer la session', { description: (error as Error).message, id: toastId })
    } finally {
      setLaunchingSessionId(null)
    }
  }

  const handleQuickCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (quickFormDisabled) {
      toast.error('Complétez les champs de la session rapide.')
      return
    }
    const durationMinutes = Number(quickForm.duration)
    if (Number.isNaN(durationMinutes) || durationMinutes <= 0) {
      toast.error('Durée invalide. Indiquez un nombre de minutes positif.')
      return
    }
    setQuickSubmitting(true)
    const start = new Date()
    const end = new Date(start.getTime() + durationMinutes * 60_000)
    const sessionId = `session-${Date.now().toString(36)}`
    try {
      await addSession({
        id: sessionId,
        course_code: quickForm.course_code,
        title: quickForm.title,
        room: quickForm.room,
        start: start.toISOString(),
        end: end.toISOString(),
      })
      toast.success('Session créée, lancement en cours…')
      setQuickForm({ course_code: '', title: '', room: '', duration: '60' })
      setQuickFormOpen(false)
      await handleLaunch(sessionId)
    } catch (error) {
      toast.error('Impossible de créer la session immédiate', { description: (error as Error).message })
    } finally {
      setQuickSubmitting(false)
    }
  }

  const handleScheduleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (scheduleFormDisabled) {
      toast.error('Complétez tous les champs de programmation.')
      return
    }
    const startDate = new Date(scheduleForm.start)
    const endDate = new Date(scheduleForm.end)
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      toast.error('Dates invalides. Utilisez le format calendrier.')
      return
    }
    if (endDate <= startDate) {
      toast.error('L’heure de fin doit être postérieure au début.')
      return
    }
    setScheduleSubmitting(true)
    const sessionId = `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    try {
      await addSession({
        id: sessionId,
        course_code: scheduleForm.course_code,
        title: scheduleForm.title,
        room: scheduleForm.room,
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      })
      toast.success('Session programmée enregistrée')
      setScheduleForm({ course_code: '', title: '', room: '', start: '', end: '' })
      setScheduleFormOpen(false)
    } catch (error) {
      toast.error('Impossible de programmer la session', { description: (error as Error).message })
    } finally {
      setScheduleSubmitting(false)
    }
  }

  const openRescheduleForm = (session: SessionState) => {
    setRescheduleTargetId(session.id)
    setRescheduleForm({
      start: toLocalDateTimeInputValue(session.start),
      end: toLocalDateTimeInputValue(session.end),
    })
  }

  const closeRescheduleForm = () => {
    setRescheduleTargetId(null)
    setRescheduleForm({ start: '', end: '' })
  }

  const handleRescheduleSubmit = async (event: FormEvent<HTMLFormElement>, sessionId: string) => {
    event.preventDefault()
    if (!rescheduleForm.start || !rescheduleForm.end) {
      toast.error('Indiquez les nouvelles dates de la session.')
      return
    }
    const startDate = parseDateTimeLocalValue(rescheduleForm.start)
    const endDate = parseDateTimeLocalValue(rescheduleForm.end)
    if (!startDate || !endDate) {
      toast.error('Format de date invalide.')
      return
    }
    if (endDate <= startDate) {
      toast.error('La fin doit être postérieure au début.')
      return
    }
    setRescheduleSubmitting(true)
    try {
      await rescheduleSessionEntry(sessionId, startDate.toISOString(), endDate.toISOString())
      toast.success('Session replanifiée')
      closeRescheduleForm()
    } catch (error) {
      toast.error('Replanification impossible', { description: (error as Error).message })
    } finally {
      setRescheduleSubmitting(false)
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    const confirmed = typeof window === 'undefined' ? true : window.confirm('Supprimer définitivement cette session ?')
    if (!confirmed) {
      return
    }
    setDeletingSessionId(sessionId)
    try {
      await deleteSessionEntry(sessionId)
      toast.success('Session supprimée')
      if (rescheduleTargetId === sessionId) {
        closeRescheduleForm()
      }
    } catch (error) {
      toast.error('Suppression impossible', { description: (error as Error).message })
    } finally {
      setDeletingSessionId(null)
    }
  }

  const goToSession = (sessionId: string) => {
    navigate(`/professor/session/${sessionId}`)
  }

  return (
    <section className="space-y-8">
      <Card title="Sessions rapides" description="Créer une session Supabase + notifications">
        <div className="grid gap-4 sm:grid-cols-2">
          <Button
            icon={<PlusCircle size={16} />}
            onClick={() => {
              setQuickFormOpen((value) => !value)
              if (scheduleFormOpen) setScheduleFormOpen(false)
            }}
            aria-expanded={quickFormOpen}
          >
            Nouvelle session immédiate
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setScheduleFormOpen((value) => !value)
              if (quickFormOpen) setQuickFormOpen(false)
            }}
            aria-expanded={scheduleFormOpen}
          >
            Programmer une session
          </Button>
        </div>

        {quickFormOpen && (
          <form className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4" onSubmit={handleQuickCreate}>
            <p className="text-sm text-white/70">Créez une session démarrant maintenant. Elle passera en direct dès que vous validez.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Code
                <Input
                  value={quickForm.course_code}
                  onChange={(event) => setQuickForm((prev) => ({ ...prev, course_code: event.target.value }))}
                  placeholder="AI-512"
                  required
                />
              </label>
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Titre
                <Input
                  value={quickForm.title}
                  onChange={(event) => setQuickForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="Vision par ordinateur"
                  required
                />
              </label>
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Salle
                <Input
                  value={quickForm.room}
                  onChange={(event) => setQuickForm((prev) => ({ ...prev, room: event.target.value }))}
                  placeholder="Lab XR"
                  required
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Durée (minutes)
                <Input
                  type="number"
                  min={15}
                  step={5}
                  value={quickForm.duration}
                  onChange={(event) => setQuickForm((prev) => ({ ...prev, duration: event.target.value }))}
                  required
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={quickSubmitting || quickFormDisabled}>
                Lancer immédiatement
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuickFormOpen(false)}
              >
                Annuler
              </Button>
            </div>
          </form>
        )}

        {scheduleFormOpen && (
          <form className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4" onSubmit={handleScheduleCreate}>
            <p className="text-sm text-white/70">Planifiez une session à venir. Elle restera en statut "Planifiée" jusqu’au lancement.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Code
                <Input
                  value={scheduleForm.course_code}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, course_code: event.target.value }))}
                  placeholder="MATH-402"
                  required
                />
              </label>
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Titre
                <Input
                  value={scheduleForm.title}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="Analyse & Probabilités"
                  required
                />
              </label>
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Salle
                <Input
                  value={scheduleForm.room}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, room: event.target.value }))}
                  placeholder="Bâtiment A - 201"
                  required
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Début
                <Input
                  type="datetime-local"
                  value={scheduleForm.start}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, start: event.target.value }))}
                  required
                />
              </label>
              <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                Fin
                <Input
                  type="datetime-local"
                  value={scheduleForm.end}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, end: event.target.value }))}
                  required
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={scheduleSubmitting || scheduleFormDisabled}>
                Enregistrer la session
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleFormOpen(false)}
              >
                Annuler
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card title="Sessions programmées" description="Lancez la session quand la classe est prête">
        <div className="space-y-4">
          {sessions.map((session) => {
            const status = statusCopy[session.status]
            return (
              <div
                key={session.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.4em] text-white/50">{session.course_code}</p>
                    <h4 className="text-xl font-semibold text-white">{session.title ?? 'Session'}</h4>
                    <p className="text-sm text-white/70">
                      Salle {session.room} · {new Date(session.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      {' -> '}
                      {new Date(session.end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex flex-col items-stretch gap-3 sm:items-end">
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      {session.status === 'live' ? (
                        <>
                          <Button
                            variant="secondary"
                            icon={<Square size={16} />}
                            onClick={async () => {
                              await endSession(session.id)
                            }}
                          >
                            Terminer la session
                          </Button>
                          <Button
                            variant="outline"
                            icon={<Eye size={16} />}
                            onClick={() => goToSession(session.id)}
                          >
                            Voir la salle
                          </Button>
                        </>
                      ) : (
                        <Button
                          icon={<PlayCircle size={16} />}
                          onClick={() => handleLaunch(session.id)}
                          disabled={session.status === 'closed' || launchingSessionId === session.id}
                        >
                          Lancer maintenant
                        </Button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        icon={<CalendarClock size={16} />}
                        onClick={() => openRescheduleForm(session)}
                      >
                        Reporter
                      </Button>
                      <Button
                        variant="danger"
                        icon={<Trash2 size={16} />}
                        onClick={() => handleDeleteSession(session.id)}
                        loading={deletingSessionId === session.id}
                      >
                        Supprimer
                      </Button>
                    </div>
                  </div>
                </div>
                {rescheduleTargetId === session.id && (
                  <form
                    className="mt-4 space-y-3 rounded-2xl border border-dashed border-white/20 bg-white/5 p-4"
                    onSubmit={(event) => handleRescheduleSubmit(event, session.id)}
                  >
                    <p className="text-sm text-white/70">Déplacez la session vers un nouveau créneau horaire.</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                        Nouveau début
                        <Input
                          type="datetime-local"
                          value={rescheduleForm.start}
                          onChange={(event) => setRescheduleForm((prev) => ({ ...prev, start: event.target.value }))}
                          required
                        />
                      </label>
                      <label className="text-xs uppercase tracking-[0.3em] text-white/60">
                        Nouvelle fin
                        <Input
                          type="datetime-local"
                          value={rescheduleForm.end}
                          onChange={(event) => setRescheduleForm((prev) => ({ ...prev, end: event.target.value }))}
                          required
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button type="submit" loading={rescheduleSubmitting}>
                        Confirmer le report
                      </Button>
                      <Button type="button" variant="outline" onClick={closeRescheduleForm}>
                        Annuler
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      </Card>

    </section>
  )
}

export default ProfessorModule
