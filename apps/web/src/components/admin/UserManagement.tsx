import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, RefreshCcw, Search, UserPlus } from 'lucide-react'
import Card from '@/components/ui/Card'
import Select from '@/components/ui/Select'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import SimpleTable from '@/components/ui/SimpleTable'
import Badge from '@/components/ui/Badge'
import { fetchUsers } from '@/lib/supabase/admin'
import type { UserProfile, UserRole } from '@/types'

const pageSize = 8

const UserManagement = () => {
  const [role, setRole] = useState<UserRole | 'all'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const queryKey = useMemo(() => ['users', role, search, page], [role, search, page])
  const { data, isLoading, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchUsers({ role, search, page, pageSize }),
  })

  const totalPages = data ? Math.ceil((data.count ?? 0) / pageSize) : 1

  return (
    <Card
      title="User Management"
      description="Pagination côté serveur, recherches et retries Supabase"
    >
      <div className="flex flex-wrap gap-3">
        <Select value={role} onChange={(event) => setRole(event.target.value as UserRole | 'all')}> 
          <option value="all">Tous les rôles</option>
          <option value="student">Étudiants</option>
          <option value="professor">Professeurs</option>
          <option value="admin">Admins</option>
        </Select>
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
          <Input
            className="pl-9"
            placeholder="Rechercher par email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <Button variant="secondary" icon={<RefreshCcw size={16} />} onClick={() => refetch()} disabled={isLoading}>
          Rafraîchir
        </Button>
        <Button
          variant="outline"
          icon={<UserPlus size={16} />}
          onClick={() => navigator.clipboard?.writeText('node scripts/seed.mjs --dry-run')}
        >
          Seed CLI
        </Button>
      </div>

      <div className="mt-6">
        <SimpleTable<UserProfile>
          data={data?.data ?? []}
          columns={[
            { key: 'email', label: 'Email' },
            {
              key: 'role',
              label: 'Rôle',
              render: (row) => <Badge variant="neutral">{row.role}</Badge>,
            },
            { key: 'pin', label: 'PIN' },
            {
              key: 'last_seen',
              label: 'Dernière activité',
              render: (row) => row.last_seen ? new Date(row.last_seen).toLocaleString() : '—',
            },
          ]}
          emptyState={isLoading ? 'Chargement…' : 'Aucun utilisateur'}
        />
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-white/60">
        <span>
          Page {page} / {totalPages || 1}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page === 1}>
            Précédent
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={page >= totalPages}
          >
            Suivant
          </Button>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
        <BarChart3 size={16} />
        Scripts de seed: `node scripts/seed.mjs --dry-run` pour prévisualiser, `node scripts/seed.mjs` pour importer.
      </div>
    </Card>
  )
}

export default UserManagement
