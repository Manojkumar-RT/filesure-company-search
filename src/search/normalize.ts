export const INPUT_LIMIT = 500,
  SCORE_LIMIT = 160
export function bounded(raw: string, max = INPUT_LIMIT) {
  return raw.slice(0, max).replace(/[\uD800-\uDBFF]$/, '')
}
const equivalents: Record<string, string> = { pvt: 'private', ltd: 'limited', co: 'company' }
export const legal = new Set(['private', 'limited', 'company', 'llp', 'opc'])
export const canonical = (word: string) =>
  Object.hasOwn(equivalents, word) ? equivalents[word] : word
export const fold = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('&', ' and ')
export function normalize(raw: string) {
  const words = fold(raw).match(/[a-z0-9]+/g) ?? []
  const tokens = words.map(canonical)
  const compactKey = words
    .join('')
    .replace(/(pvt|private)(ltd|limited)$/, 'privatelimited')
    .replace(/ltd$/, 'limited')
  return {
    raw,
    compactKey,
    tokens,
    key: tokens.join(' '),
    joined: words.join(''),
    core: tokens.filter((t) => !legal.has(t)).join(' '),
  }
}
export type Name = ReturnType<typeof normalize>
