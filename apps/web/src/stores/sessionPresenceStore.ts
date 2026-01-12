import { create } from 'zustand'
import type { SessionPresenceRecord } from '@/types'
import {
  fetchPresenceRecords,
  insertPresenceRecord,
  deletePresenceRecords,
  replaceLocalPresence,
} from '@/lib/supabase/attendance'
import { isMockSupabase } from '@/lib/envFlags'

const ensureRecordShape = (record: SessionPresenceRecord): SessionPresenceRecord => ({
  ...record,
  fullyValidated: record.fullyValidated ?? (record.gpsValidated && record.biometricValidated),
})

interface SessionPresenceStore {
  records: SessionPresenceRecord[]
  loading: boolean
  initialized: boolean
  error?: string
  load: () => Promise<void>
  recordAttendance: (record: SessionPresenceRecord) => Promise<void>
  clearSession: (sessionId: string) => Promise<void>
}

export const useSessionPresenceStore = create<SessionPresenceStore>((set) => ({
  records: [],
  loading: false,
  initialized: false,
  error: undefined,
  load: async () => {
    set({ loading: true })
    try {
      const data = (await fetchPresenceRecords()).map(ensureRecordShape)
      if (isMockSupabase) {
        replaceLocalPresence(data)
      }
      set({ records: data, loading: false, initialized: true, error: undefined })
    } catch (error) {
      console.error('Unable to load attendance records', error)
      set({ loading: false, initialized: true, error: (error as Error).message })
    }
  },
  recordAttendance: async (record) => {
    set(({ records }) => {
      const normalized = records.map(ensureRecordShape)
      const withoutExisting = normalized.filter(
        (existing) => !(existing.sessionId === record.sessionId && existing.userId === record.userId)
      )
      const payload = ensureRecordShape(record)
      const revised = [...withoutExisting, payload]
      if (isMockSupabase) {
        replaceLocalPresence(revised)
      }
      return { records: revised }
    })
    try {
      await insertPresenceRecord(ensureRecordShape(record))
    } catch (error) {
      console.error('Unable to record attendance', error)
      set({ error: (error as Error).message })
    }
  },
  clearSession: async (sessionId) => {
    set(({ records }) => {
      const filtered = records.filter((record) => record.sessionId !== sessionId)
      if (isMockSupabase) {
        replaceLocalPresence(filtered)
      }
      return { records: filtered }
    })
    try {
      await deletePresenceRecords(sessionId)
    } catch (error) {
      console.error('Unable to clear session attendance', error)
      set({ error: (error as Error).message })
    }
  },
}))

export const recordSessionPresence = async (
  input: Omit<SessionPresenceRecord, 'timestamp'> & { timestamp?: string }
) => {
  const { recordAttendance } = useSessionPresenceStore.getState()
  const fullyValidated = input.gpsValidated && input.biometricValidated
  if (!fullyValidated) {
    console.warn('Attendance requires GPS + biométrie. Enregistrement ignoré pour', input.userId)
    return
  }
  await recordAttendance({
    ...input,
    fullyValidated,
    timestamp: input.timestamp ?? new Date().toISOString(),
  })
}

export const clearSessionPresence = async (sessionId: string) => {
  await useSessionPresenceStore.getState().clearSession(sessionId)
}

export const getSessionPresence = (sessionId: string) => {
  return useSessionPresenceStore.getState().records.filter((record) => record.sessionId === sessionId)
}
