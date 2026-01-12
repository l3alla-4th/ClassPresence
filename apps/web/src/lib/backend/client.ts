import { env } from '@/lib/env'

const backendBase = env.VITE_PYTHON_BACKEND_URL.replace(/\/$/, '')

export class BackendError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

interface RequestOptions extends RequestInit {
  skipJson?: boolean
}

export async function backendRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipJson, headers, body, ...rest } = options
  const response = await fetch(`${backendBase}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(headers ?? {}),
    },
    body,
    ...rest,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new BackendError(response.status, message)
  }

  if (skipJson) {
    return undefined as T
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
