const PIN_LENGTH = 6

export const generatePin = (seed: string) => {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(index)
    hash |= 0
  }
  const value = Math.abs(hash % 1_000_000)
  return value.toString().padStart(PIN_LENGTH, '0')
}

