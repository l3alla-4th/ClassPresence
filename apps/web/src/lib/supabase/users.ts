import supabase from '@/lib/supabase/client'
import type { RegisteredUser, UserRole } from '@/types'
import { generatePin } from '@/lib/localUsers'
import { isMockSupabase } from '@/lib/envFlags'
import { backendRequest, BackendError } from '@/lib/backend/client'

const TABLE = 'cp_users'

type UserRow = {
  id: string
  identifier: string
  password: string
  role: UserRole
  pin: string | null
  full_name?: string | null
  center?: string | null
  group?: string | null
  branch?: string | null
}

const mapRowToUser = (row: UserRow): RegisteredUser => ({
  identifier: row.identifier,
  password: row.password,
  role: row.role,
  pin: row.pin ?? generatePin(row.identifier),
  fullName: row.full_name ?? undefined,
  center: row.center ?? undefined,
  group: row.group ?? undefined,
  branch: row.branch ?? undefined,
})

export async function fetchRegisteredUsersRemote(): Promise<RegisteredUser[]> {
  if (isMockSupabase) {
    return backendRequest<RegisteredUser[]>('/users')
  }
  const { data, error } = await supabase.from<UserRow>(TABLE).select('*')
  if (error) throw error
  return (data ?? []).map(mapRowToUser)
}

export async function findRegisteredUserRemote(identifier: string): Promise<RegisteredUser | null> {
  if (isMockSupabase) {
    try {
      return await backendRequest<RegisteredUser>(`/users/${identifier.toLowerCase()}`)
    } catch (error) {
      if (error instanceof BackendError && error.status === 404) {
        return null
      }
      throw error
    }
  }
  const { data, error } = await supabase
    .from<UserRow>(TABLE)
    .select('*')
    .eq('identifier', identifier.toLowerCase())
    .maybeSingle()
  if (error) throw error
  return data ? mapRowToUser(data) : null
}

export async function createRegisteredUserRemote(payload: {
  identifier: string
  password: string
  role: UserRole
  fullName?: string
  pin: string
  center?: string
  group?: string
  branch?: string
  professorCode?: string
}) {
  if (isMockSupabase) {
    await backendRequest('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return
  }
  const record = {
    identifier: payload.identifier.toLowerCase(),
    password: payload.password,
    role: payload.role,
    pin: payload.pin,
    full_name: payload.fullName ?? null,
    center: payload.center ?? null,
    group: payload.group ?? null,
    branch: payload.branch ?? null,
  }
  const { error } = await supabase.from(TABLE).insert(record)
  if (error) throw error
}
