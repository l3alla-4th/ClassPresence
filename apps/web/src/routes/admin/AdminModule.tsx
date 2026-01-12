import { useEffect, useState } from 'react'
import UserManagement from '@/components/admin/UserManagement'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { Github, ListChecks, Clipboard } from 'lucide-react'
import { getProfessorPasscodeMeta } from '@/lib/security/professorPasscode'

const AdminModule = () => {
  const [codeMeta, setCodeMeta] = useState(() => getProfessorPasscodeMeta())

  useEffect(() => {
    const intervalId = window.setInterval(() => setCodeMeta(getProfessorPasscodeMeta()), 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  const minutes = Math.floor(codeMeta.msUntilNextRotation / 60000)
  const seconds = Math.floor((codeMeta.msUntilNextRotation % 60000) / 1000)
  const countdown = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`

  const copyCode = async () => {
    try {
      await navigator.clipboard?.writeText(codeMeta.code)
    } catch {
      // no-op
    }
  }

  return (
    <section className="space-y-8">
      <Card title="Qualité & Pipelines">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" icon={<ListChecks size={16} />} onClick={() => navigator.clipboard?.writeText('npm run check')}>
            Copier `npm run check`
          </Button>
          <Button variant="outline" icon={<Github size={16} />}
            onClick={() => navigator.clipboard?.writeText('.github/workflows/ci.yml')}
          >
            Workflow CI
          </Button>
        </div>
      </Card>
      <Card title="Code professeur" description="À communiquer aux enseignants souhaitant ouvrir des sessions.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/50">Code actuel</p>
            <p className="text-4xl font-mono text-white">{codeMeta.code}</p>
            <p className="text-xs text-white/60">Expire dans {countdown}</p>
          </div>
          <Button variant="secondary" icon={<Clipboard size={16} />} onClick={copyCode}>
            Copier le code
          </Button>
        </div>
      </Card>
      <UserManagement />
    </section>
  )
}

export default AdminModule
