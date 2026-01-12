import supabase from '@/lib/supabase/client'
import { isMockSupabase } from '@/lib/envFlags'
import type { SessionAnchor, SessionStatus, SessionWithState } from '@/types'
import { backendRequest } from '@/lib/backend/client'

const TABLE = 'cp_sessions'
const LOCAL_KEY = 'cp-sessions'

const seedSessions: SessionWithState[] = [
  {
    id: 'session-math-01',
    course_code: 'MATH-402',
    title: 'Analyse & Probabilités',
    room: 'Bâtiment A - 201',
    start: '2026-01-11T09:30:00Z',
    end: '2026-01-11T10:30:00Z',
    status: 'scheduled',
  },
  {
    id: 'session-ai-12',
    course_code: 'AI-512',
    title: 'Vision par ordinateur',
    room: 'Lab XR',
    start: '2026-01-11T13:00:00Z',
    end: '2026-01-11T14:30:00Z',
    status: 'scheduled',
  },
  {
    id: 'session-iot-21',
    course_code: 'IOT-210',
    title: 'Edge & capteurs',
    room: 'FabLab 3',
    start: '2026-01-12T08:15:00Z',
    end: '2026-01-12T10:15:00Z',
    status: 'closed',
  },
]

const writeLocalSessions = (sessions: SessionWithState[]) => {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(sessions))
}

type SessionRow = {
  id: string
  course_code: string
  room: string
  start: string
  end: string
  status: SessionStatus
  title?: string | null
  anchor_latitude?: number | null
  anchor_longitude?: number | null
}

const mapRowToSession = (row: SessionRow): SessionWithState => ({
  id: row.id,
  course_code: row.course_code,
  title: row.title ?? undefined,
  room: row.room,
  start: row.start,
  end: row.end,
  status: row.status,
  anchor:
    row.anchor_latitude != null && row.anchor_longitude != null
      ? { latitude: row.anchor_latitude, longitude: row.anchor_longitude }
      : undefined,
})

export const fetchSessions = async (): Promise<SessionWithState[]> => {
  if (isMockSupabase) {
    return backendRequest<SessionWithState[]>('/sessions')
  }
  const { data, error } = await supabase
    .from<SessionRow>(TABLE)
    .select('*')
    .order('start')
  if (error) throw error
  const records = data ?? []
  return records.map((row) => mapRowToSession(row))
}

export const updateSessionStatus = async (sessionId: string, status: SessionStatus, anchor?: SessionAnchor) => {
  if (isMockSupabase) {
    await backendRequest(`/sessions/${sessionId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, anchor }),
    })
    return
  }
  const payload: Record<string, unknown> = { status }
  if (anchor) {
    payload.anchor_latitude = anchor.latitude
    payload.anchor_longitude = anchor.longitude
  }
  const { error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq('id', sessionId)
  if (error) throw error
}

export const insertSession = async (session: SessionWithState) => {
  if (isMockSupabase) {
    await backendRequest('/sessions', {
      method: 'POST',
      body: JSON.stringify(session),
    })
    return
  }
  const payload: Record<string, unknown> = {
    id: session.id,
    course_code: session.course_code,
    room: session.room,
    start: session.start,
    end: session.end,
    status: session.status,
    title: session.title,
  }
  if (session.anchor) {
    payload.anchor_latitude = session.anchor.latitude
    payload.anchor_longitude = session.anchor.longitude
  }
  const { error } = await supabase.from(TABLE).insert(payload)
  if (error) throw error
}

export const deleteSession = async (sessionId: string) => {
  if (isMockSupabase) {
    await backendRequest(`/sessions/${sessionId}`, { method: 'DELETE' })
    return
  }
  const { error } = await supabase.from(TABLE).delete().eq('id', sessionId)
  if (error) throw error
}

export const rescheduleSession = async (sessionId: string, start: string, end: string) => {
  if (isMockSupabase) {
    await backendRequest(`/sessions/${sessionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ start, end }),
    })
    return
  }
  const { error } = await supabase
    .from(TABLE)
    .update({ start, end })
    .eq('id', sessionId)
  if (error) throw error
}

export const replaceLocalSessions = (sessions: SessionWithState[]) => {
  writeLocalSessions(sessions)
}

export { seedSessions as defaultSessionSeed }
