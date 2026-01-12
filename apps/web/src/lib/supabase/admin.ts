import supabase from '@/lib/supabase/client'
import type { UserProfile, UserRole } from '@/types'
import { exponentialRetry } from '@/lib/retry'
import { isMockSupabase } from '@/lib/envFlags'
import { mockUsers } from '@/data/mockUsers'
import { fetchRegisteredUsersRemote } from '@/lib/supabase/users'

export interface PaginatedResult<T> {
  data: T[]
  count: number
}

export interface QueryUsersParams {
  role?: UserRole | 'all'
  page?: number
  pageSize?: number
  search?: string
}

export async function fetchUsers({ role = 'all', page = 1, pageSize = 10, search }: QueryUsersParams): Promise<PaginatedResult<UserProfile>> {
  return exponentialRetry(async () => {
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    if (isMockSupabase) {
      return buildLocalDirectory({ role, search, from, to })
    }

    let query = supabase.from('users_view').select('*', { count: 'exact' }).range(from, to)
    if (role !== 'all') query = query.eq('role', role)
    if (search) query = query.ilike('email', `%${search}%`)

    const { data, error, count } = await query
    if (error) throw error

    return { data: data ?? [], count: count ?? 0 }
  })
}

export async function deleteUser(userId: string) {
  if (isMockSupabase) throw new Error('Supprimez les comptes depuis Supabase une fois configuré')
  const { error } = await supabase.from('users').delete().eq('id', userId)
  if (error) throw error
}

export async function createUser(payload: Partial<UserProfile>) {
  if (isMockSupabase) throw new Error('Ajoutez les comptes dans Supabase une fois configuré')
  const { error } = await supabase.from('users').insert(payload)
  if (error) throw error
}

interface LocalDirectoryParams {
  role: UserRole | 'all'
  search?: string
  from: number
  to: number
}

const buildLocalDirectory = async ({ role, search, from, to }: LocalDirectoryParams): Promise<PaginatedResult<UserProfile>> => {
  const normalizedSearch = search?.trim().toLowerCase() ?? ''
  const registeredSource = await fetchRegisteredUsersRemote()
  const registered = registeredSource.map<UserProfile>((record) => ({
    id: `local-${record.identifier}`,
    email: record.fullName ? `${record.fullName} <${record.identifier}>` : record.identifier,
    role: record.role,
    pin: record.pin,
    last_seen: new Date().toISOString(),
  }))

  const dataset = registered.length > 0 ? registered : mockUsers
  const filtered = dataset.filter((user) => {
    const matchesRole = role === 'all' || user.role === role
    const matchesSearch = normalizedSearch
      ? user.email.toLowerCase().includes(normalizedSearch)
      : true
    return matchesRole && matchesSearch
  })

  return {
    data: filtered.slice(from, to + 1),
    count: filtered.length,
  }
}
