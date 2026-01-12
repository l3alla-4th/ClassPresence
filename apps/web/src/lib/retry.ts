export interface RetryOptions {
  attempts?: number
  baseDelayMs?: number
}

export async function exponentialRetry<T>(fn: () => Promise<T>, options: RetryOptions = {}) {
  const { attempts = 3, baseDelayMs = 400 } = options

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await fn()
    } catch (error) {
      if (attempt === attempts - 1) throw error
      const delay = baseDelayMs * 2 ** attempt
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  throw new Error('Retry attempts exhausted')
}
