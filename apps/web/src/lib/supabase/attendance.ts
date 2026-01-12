import supabase from '@/lib/supabase/client'
import { isMockSupabase } from '@/lib/envFlags'
import type { SessionPresenceRecord } from '@/types'
import { backendRequest } from '@/lib/backend/client'

const TABLE = 'cp_session_presence'
const LOCAL_KEY = 'cp-session-presence'

type PresenceRow = {
  id: string
  session_id: string
  user_id: string
  gps_validated: boolean
  biometric_validated: boolean
  timestamp: string
  fully_validated: boolean
}

const mapRow = (row: PresenceRow): SessionPresenceRecord => ({
  sessionId: row.session_id,
  userId: row.user_id,
  gpsValidated: row.gps_validated,
  biometricValidated: row.biometric_validated,
  timestamp: row.timestamp,
  fullyValidated: row.fully_validated,
})

const writeLocalPresence = (records: SessionPresenceRecord[]) => {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(records))
}

export const fetchPresenceRecords = async (): Promise<SessionPresenceRecord[]> => {
  if (isMockSupabase) {
    return backendRequest<SessionPresenceRecord[]>('/attendance')
  }
  const { data, error } = await supabase.from<PresenceRow>(TABLE).select('*')
  if (error) throw error
  return (data ?? []).map(mapRow)
}

export const insertPresenceRecord = async (record: SessionPresenceRecord) => {
  if (isMockSupabase) {
    await backendRequest('/attendance', {
      method: 'POST',
      body: JSON.stringify(record),
    })
    return
  }
  const payload = {
    session_id: record.sessionId,
    user_id: record.userId,
    gps_validated: record.gpsValidated,
    biometric_validated: record.biometricValidated,
    timestamp: record.timestamp,
    fully_validated: record.fullyValidated,
  }
  const { error } = await supabase.from(TABLE).upsert(payload, { onConflict: 'session_id,user_id' })
  if (error) throw error
}

export const deletePresenceRecords = async (sessionId: string) => {
  if (isMockSupabase) {
    await backendRequest(`/attendance/${sessionId}`, {
      method: 'DELETE',
      skipJson: true,
    })
    return
  }
  const { error } = await supabase.from(TABLE).delete().eq('session_id', sessionId)
  if (error) throw error
}

export const replaceLocalPresence = (records: SessionPresenceRecord[]) => {
  writeLocalPresence(records)
}
