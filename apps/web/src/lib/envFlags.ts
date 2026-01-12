import { env } from '@/lib/env'

const PLACEHOLDER_DOMAIN = 'YOUR-PROJECT'
const PLACEHOLDER_KEY = 'replace-me'

export const isMockSupabase =
  env.VITE_SUPABASE_URL.includes(PLACEHOLDER_DOMAIN) || env.VITE_SUPABASE_ANON_KEY === PLACEHOLDER_KEY
