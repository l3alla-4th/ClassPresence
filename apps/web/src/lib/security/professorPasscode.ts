const DEFAULT_SALT = import.meta.env.VITE_PROFESSOR_CODE_SALT ?? 'CLASS_PRESENCE_ROTATION_KEY'
const WINDOW_MINUTES = Number(import.meta.env.VITE_PROFESSOR_CODE_WINDOW ?? 30)
const WINDOW_MS = WINDOW_MINUTES * 60 * 1000

const computeCodeForWindow = (windowIndex: number, salt: string) => {
  let value = 0
  const seed = `${salt}-${windowIndex}`
  for (let index = 0; index < seed.length; index += 1) {
    value = (value * 31 + seed.charCodeAt(index)) % 1_000_000
  }
  return value.toString().padStart(6, '0')
}

const getWindowIndex = (date = new Date()) => Math.floor(date.getTime() / WINDOW_MS)

export const getProfessorPasscode = (date = new Date(), salt = DEFAULT_SALT) => {
  return computeCodeForWindow(getWindowIndex(date), salt)
}

export const getProfessorPasscodeMeta = (date = new Date(), salt = DEFAULT_SALT) => {
  const code = getProfessorPasscode(date, salt)
  const msUntilNextRotation = WINDOW_MS - (date.getTime() % WINDOW_MS)
  return { code, msUntilNextRotation }
}

export const isProfessorCodeValid = (input: string, date = new Date(), salt = DEFAULT_SALT) => {
  const normalized = input.trim()
  if (!normalized) return false
  const currentWindow = getWindowIndex(date)
  if (normalized === computeCodeForWindow(currentWindow, salt)) {
    return true
  }
  return normalized === computeCodeForWindow(Math.max(0, currentWindow - 1), salt)
}
