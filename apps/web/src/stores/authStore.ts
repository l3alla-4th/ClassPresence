import { create } from 'zustand'
import type { AuthUser, RegisteredUser, UserRole } from '@/types'
import { findRegisteredUserRemote, createRegisteredUserRemote } from '@/lib/supabase/users'
import { isProfessorCodeValid } from '@/lib/security/professorPasscode'

interface AuthState {
  user: AuthUser | null
  login: (identifier: string, password: string) => Promise<AuthUser>
  register: (input: {
    identifier: string
    password: string
    role: UserRole
    fullName?: string
    pin: string
    center?: string
    group?: string
    branch?: string
    professorCode?: string
  }) => Promise<void>
  logout: () => void
}

const CURRENT_USER_KEY = 'cp-current-user'

const persistCurrentUser = (user: AuthUser | null) => {
  if (typeof window === 'undefined') return
  if (user) {
    window.localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
  } else {
    window.localStorage.removeItem(CURRENT_USER_KEY)
  }
}

const readCurrentUser = (): AuthUser | null => {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(CURRENT_USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

const findUser = async (identifier: string): Promise<RegisteredUser | null> => {
  return findRegisteredUserRemote(identifier)
}

const authenticate = async (identifier: string, password: string): Promise<AuthUser> => {
  const normalizedIdentifier = identifier.trim().toLowerCase()
  if (normalizedIdentifier === 'admin' && password === 'admin') {
    return { identifier: 'admin', role: 'admin' }
  }

  const match = await findUser(normalizedIdentifier)
  if (!match || match.password !== password) {
    throw new Error('Identifiants invalides')
  }

  return { identifier: match.identifier, role: match.role }
}

const ensureUserAvailable = async (identifier: string) => {
  const normalized = identifier.trim().toLowerCase()
  if (normalized === 'admin') {
    throw new Error('Identifiant réservé')
  }
  const existing = await findUser(normalized)
  if (existing) {
    throw new Error('Un compte existe déjà pour cet identifiant')
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: readCurrentUser(),
  login: async (identifier, password) => {
    const user = await authenticate(identifier, password)
    persistCurrentUser(user)
    set({ user })
    return user
  },
  register: async ({ identifier, password, role, fullName, pin, center, group, branch, professorCode }) => {
    const normalizedIdentifier = identifier.trim().toLowerCase()
    const normalizedPin = pin.trim()
    const normalizedCenter = center?.trim() || undefined
    const normalizedGroup = group?.trim() || undefined
    const normalizedBranch = branch?.trim() || undefined
    const normalizedProfessorCode = professorCode?.trim() || undefined
    if (!normalizedIdentifier || !password || !normalizedPin) {
      throw new Error('Identifiant, mot de passe et PIN requis')
    }
    if (!/^\d{4,6}$/.test(normalizedPin)) {
      throw new Error('Le PIN doit contenir 4 à 6 chiffres')
    }
    if (role === 'student') {
      if (!normalizedCenter || !normalizedGroup || !normalizedBranch) {
        throw new Error('Centre, groupe et filière requis pour les étudiants')
      }
    }
    if (role === 'professor') {
      if (!normalizedProfessorCode) {
        throw new Error('Code professeur requis')
      }
      if (!isProfessorCodeValid(normalizedProfessorCode)) {
        throw new Error('Code professeur invalide ou expiré')
      }
    }
    await ensureUserAvailable(normalizedIdentifier)

    await createRegisteredUserRemote({
      identifier: normalizedIdentifier,
      password,
      role,
      fullName,
      pin: normalizedPin,
      center: normalizedCenter,
      group: normalizedGroup,
      branch: normalizedBranch,
      professorCode: normalizedProfessorCode,
    })
  },
  logout: () => {
    persistCurrentUser(null)
    set({ user: null })
  },
}))
