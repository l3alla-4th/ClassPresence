import { create } from 'zustand'
import type { Session, SessionAnchor, SessionWithState } from '@/types'
import { clearSessionPresence } from '@/stores/sessionPresenceStore'
import {
  fetchSessions,
  updateSessionStatus,
  insertSession,
  deleteSession as deleteSessionRemote,
  rescheduleSession as rescheduleSessionRemote,
  defaultSessionSeed,
  replaceLocalSessions,
} from '@/lib/supabase/sessions'
import { isMockSupabase } from '@/lib/envFlags'

interface SessionStore {
  sessions: SessionWithState[]
  loading: boolean
  initialized: boolean
  error?: string
  loadSessions: () => Promise<void>
  startSession: (sessionId: string, anchor?: SessionAnchor) => Promise<void>
  endSession: (sessionId: string) => Promise<void>
  addSession: (session: Session) => Promise<void>
  deleteSession: (sessionId: string) => Promise<void>
  rescheduleSession: (sessionId: string, start: string, end: string) => Promise<void>
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  sessions: defaultSessionSeed,
  loading: false,
  initialized: false,
  error: undefined,
  loadSessions: async () => {
    set({ loading: true })
    try {
      const data = await fetchSessions()
      set({ sessions: data, loading: false, initialized: true, error: undefined })
    } catch (error) {
      console.error('Unable to load sessions', error)
      set({ loading: false, initialized: true, error: (error as Error).message })
    }
  },
  startSession: async (sessionId, anchor) => {
    const state = get()
    const updated = state.sessions.map((session) =>
      session.id === sessionId
        ? { ...session, status: 'live', anchor: anchor ?? session.anchor }
        : session.status === 'live'
          ? { ...session, status: 'closed' }
          : session
    )
    set({ sessions: updated })
    if (isMockSupabase) {
      replaceLocalSessions(updated)
    }
    try {
      const toClose = state.sessions.filter((session) => session.status === 'live' && session.id !== sessionId)
      await Promise.all([
        updateSessionStatus(sessionId, 'live', anchor),
        ...toClose.map((session) => updateSessionStatus(session.id, 'closed')),
      ])
    } catch (error) {
      console.error('Unable to start session', error)
      set({ error: (error as Error).message })
    }
    await clearSessionPresence(sessionId)
  },
  endSession: async (sessionId) => {
    const updated = get().sessions.map((session) =>
      session.id === sessionId ? { ...session, status: 'closed' } : session
    )
    set({ sessions: updated })
    if (isMockSupabase) {
      replaceLocalSessions(updated)
    }
    try {
      await updateSessionStatus(sessionId, 'closed')
    } catch (error) {
      console.error('Unable to end session', error)
      set({ error: (error as Error).message })
    }
  },
  addSession: async (session) => {
    const exists = get().sessions.some((item) => item.id === session.id)
    if (exists) return
    const record: SessionWithState = { ...session, status: 'scheduled' }
    set(({ sessions }) => ({ sessions: [...sessions, record] }))
    if (isMockSupabase) {
      replaceLocalSessions(get().sessions)
    }
    try {
      await insertSession(record)
    } catch (error) {
      console.error('Unable to add session', error)
      set({ error: (error as Error).message })
    }
  },
  deleteSession: async (sessionId) => {
    const currentSessions = get().sessions
    const filtered = currentSessions.filter((session) => session.id !== sessionId)
    if (filtered.length === currentSessions.length) {
      return
    }
    set({ sessions: filtered })
    if (isMockSupabase) {
      replaceLocalSessions(filtered)
    }
    try {
      await deleteSessionRemote(sessionId)
      await clearSessionPresence(sessionId)
    } catch (error) {
      console.error('Unable to delete session', error)
      set({ sessions: currentSessions, error: (error as Error).message })
      if (isMockSupabase) {
        replaceLocalSessions(currentSessions)
      }
    }
  },
  rescheduleSession: async (sessionId, start, end) => {
    const currentSessions = get().sessions
    let touched = false
    const updated = currentSessions.map((session) => {
      if (session.id === sessionId) {
        touched = true
        return { ...session, start, end }
      }
      return session
    })
    if (!touched) {
      return
    }
    set({ sessions: updated })
    if (isMockSupabase) {
      replaceLocalSessions(updated)
    }
    try {
      await rescheduleSessionRemote(sessionId, start, end)
    } catch (error) {
      console.error('Unable to reschedule session', error)
      set({ sessions: currentSessions, error: (error as Error).message })
      if (isMockSupabase) {
        replaceLocalSessions(currentSessions)
      }
    }
  },
}))

export type SessionState = SessionWithState

export const isSessionLive = (sessionId: string) =>
  useSessionStore.getState().sessions.some((session) => session.id === sessionId && session.status === 'live')

export const getLiveSessions = () =>
  useSessionStore.getState().sessions.filter((session) => session.status === 'live')
