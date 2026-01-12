import { createStore, get, set } from 'idb-keyval'

const store = createStore('classpresence', 'offline-cache')

export const storage = {
  async get<T>(key: string, fallback: T): Promise<T> {
    const value = await get(key, store)
    return (value as T | undefined) ?? fallback
  },
  async set<T>(key: string, value: T) {
    await set(key, value, store)
  },
}
