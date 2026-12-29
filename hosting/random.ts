// Browser-compatible implementation of the two Node APIs used by the game engine.
export const randomUUID = () => crypto.randomUUID()
export function randomInt(min: number, max?: number) {
  if (max === undefined) {
    max = min
    min = 0
  }
  const range = max - min
  const upper = 2 ** 32 - (2 ** 32 % range)
  const sample = new Uint32Array(1)
  do crypto.getRandomValues(sample)
  while (sample[0] >= upper)
  return min + (sample[0] % range)
}
