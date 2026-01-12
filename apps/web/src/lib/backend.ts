import { env } from '@/lib/env'

interface StatusPayload {
  online: boolean
  message?: string
  checkedAt?: string
}

export async function checkPythonHealth(): Promise<StatusPayload> {
  try {
    const response = await fetch(`${env.VITE_PYTHON_BACKEND_URL}/health`, { cache: 'no-store' })
    if (!response.ok) throw new Error('HTTP error')
    const data = await response.json()
    return {
      online: true,
      message: data.status,
      checkedAt: data.time,
    }
  } catch (error) {
    return {
      online: false,
      message: (error as Error).message ?? 'Injoignable',
      checkedAt: new Date().toISOString(),
    }
  }
}
