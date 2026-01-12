import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { Activity, Satellite, RefreshCcw } from 'lucide-react'

const mockSessions = [
  { id: '1', course: 'MATH101', room: 'A104', students: 28, present: 23, status: 'En cours' },
  { id: '2', course: 'PHY220', room: 'B201', students: 32, present: 0, status: 'Planifié' },
]

const SessionMonitor = () => (
  <Card title="Session Monitoring" description="Vue temps réel sur les classes en cours">
    <div className="space-y-4">
      {mockSessions.map((session) => (
        <div key={session.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-white/50">{session.course}</p>
              <h4 className="text-xl font-semibold text-white">Salle {session.room}</h4>
            </div>
            <Badge variant={session.status === 'En cours' ? 'success' : 'neutral'}>{session.status}</Badge>
          </div>
          <div className="mt-4 grid gap-4 text-sm text-white/70 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-brand-200" /> {session.present}/{session.students} présents
            </div>
            <div className="flex items-center gap-2">
              <Satellite size={16} className="text-brand-200" /> GPS strict
            </div>
            <Button variant="secondary" size="sm" icon={<RefreshCcw size={14} />}>Synchroniser Supabase</Button>
          </div>
        </div>
      ))}
    </div>
  </Card>
)

export default SessionMonitor
