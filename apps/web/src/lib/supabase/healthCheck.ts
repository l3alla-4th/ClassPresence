import { env } from '@/lib/env'
import { isMockSupabase } from '@/lib/envFlags'

interface StatusPayload {
  online: boolean
  message?: string
  checkedAt?: string
}

export async function checkSupabaseHealth(): Promise<StatusPayload> {
  if (isMockSupabase) {
    return {
      online: true,
      message: 'Mode maquette (configurez Supabase pour la production)',
      checkedAt: new Date().toISOString(),
    }
  }

  const url = `${env.VITE_SUPABASE_URL}/functions/v1/${env.VITE_SUPABASE_EDGE_FUNCTION}`
  try {
    const response = await fetch(url, { method: 'POST', body: JSON.stringify({ ping: true }) })
    if (!response.ok) throw new Error('HTTP error')
    return {
      online: true,
      message: 'Edge OK',
      checkedAt: new Date().toISOString(),
    }
  } catch (error) {
    return {
      online: false,
      message: (error as Error).message ?? 'Supabase injoignable',
      checkedAt: new Date().toISOString(),
    }
  }
}
