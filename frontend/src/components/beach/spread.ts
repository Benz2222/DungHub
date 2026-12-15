/**
 * A fixed "random" number from 0 to 1 for each index, so the clouds, stars and glints land in the
 * same places on every render (and in tests and screenshots).
 */
export function spread(i: number, salt = 0): number {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}
