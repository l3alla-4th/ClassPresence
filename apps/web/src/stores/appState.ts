import { create } from 'zustand'

interface StatusPayload {
  online: boolean
  message?: string
  checkedAt?: string
}

interface AppState {
  supabaseOnline: boolean
  pythonOnline: boolean
  supabaseMessage?: string
  pythonMessage?: string
  supabaseCheckedAt?: string
  pythonCheckedAt?: string
  setSupabaseStatus: (payload: StatusPayload) => void
  setPythonStatus: (payload: StatusPayload) => void
}

export const useAppState = create<AppState>((set) => ({
  supabaseOnline: true,
  pythonOnline: true,
  setSupabaseStatus: ({ online, message, checkedAt }) =>
    set({ supabaseOnline: online, supabaseMessage: message, supabaseCheckedAt: checkedAt }),
  setPythonStatus: ({ online, message, checkedAt }) =>
    set({ pythonOnline: online, pythonMessage: message, pythonCheckedAt: checkedAt }),
}))
