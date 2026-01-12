export type UserRole = 'student' | 'professor' | 'admin'

export interface UserProfile {
  id: string
  email: string
  role: UserRole
  pin: string
  last_seen?: string
}

export interface Course {
  id: string
  code: string
  title: string
}

export interface SessionAnchor {
  latitude: number
  longitude: number
}

export interface Session {
  id: string
  course_code: string
  room: string
  start: string
  end: string
  title?: string
  anchor?: SessionAnchor
}

export type SessionStatus = 'scheduled' | 'live' | 'closed'

export interface SessionWithState extends Session {
  status: SessionStatus
}

export interface AuthUser {
  identifier: string
  role: UserRole
}

export interface RegisteredUser {
  identifier: string
  password: string
  role: UserRole
  pin: string
  fullName?: string
  center?: string
  group?: string
  branch?: string
}

export interface SessionPresenceRecord {
  sessionId: string
  userId: string
  gpsValidated: boolean
  biometricValidated: boolean
  timestamp: string
  fullyValidated: boolean
}
