import { distance } from './distance.ts'
import { legal, type Name } from './normalize.ts'
export type MatchType =
  'all' | 'exact' | 'equivalent' | 'core' | 'prefix' | 'tokens' | 'partial' | 'fuzzy'
export function score(rank: number, matchType: MatchType, editDistance = 0) {
  return { rank, matchType, editDistance }
}
export const tolerance = (word: string) => (word.length < 4 ? 0 : word.length < 8 ? 1 : 2)

export function rankName(
  q: Name,
  n: Name,
  alias: boolean,
  edits: (a: string, b: string) => number,
) {
  const penalty = alias ? 1 : 0
  if (n.key === q.key) {
    const literal = q.raw.toLowerCase() === n.raw.toLowerCase()
    return score(2 * penalty + Number(!literal), literal ? 'exact' : 'equivalent')
  }
  if (n.joined === q.joined || n.compactKey === q.compactKey)
    return score(1 + 2 * penalty, 'equivalent')
  if (n.core === q.key) return score(4 + penalty, 'core')
  if (n.key.startsWith(q.key) || n.joined.startsWith(q.joined)) return score(6 + penalty, 'prefix')
  // Short prefixes like 'li' must not retrieve every Limited company.
  if (q.joined.length < 4 && !n.core.split(' ').some((w) => w.startsWith(q.joined))) return
  if (
    q.tokens.length === 1 &&
    q.joined.length >= 4 &&
    n.core.replaceAll(' ', '').includes(q.joined)
  )
    return score(10 + penalty, 'partial')
  if (q.tokens.length === 1 && q.joined.length >= 8) {
    const joinedCore = n.core.replaceAll(' ', '')
    if (Math.abs(q.joined.length - joinedCore.length) <= 1 && edits(q.joined, joinedCore) === 1)
      return score(12 + penalty, 'fuzzy', 1)
  }
  if (q.tokens.length > n.tokens.length) return
  // A single token cannot satisfy two query words. Match whole words before prefixes.
  const available = new Set(n.tokens)
  const pending = q.tokens.filter((t) => !available.delete(t))
  let total = 0
  for (const t of pending) {
    const prefix = [...available].find((w) => w.startsWith(t))
    if (prefix) {
      available.delete(prefix)
      continue
    }
    if (legal.has(t) || !tolerance(t)) return
    let cost = tolerance(t) + 1,
      best = ''
    for (const word of available) {
      const d = edits(t, word)
      if (d < cost) {
        cost = d
        best = word
      }
    }
    if (!best) return
    available.delete(best)
    total += cost
    if (total > 2) return
  }
  // Prefer the closer business name when only an extra 'India' separates candidates.
  const extra = available.has('india') ? 0.25 : 0
  return total ? score(12 + penalty + extra, 'fuzzy', total) : score(8 + penalty + extra, 'tokens')
}
export function rankNumber(q: string, cin: string) {
  if (q === cin) return score(0, 'exact')
  if (cin.startsWith(q) || cin.endsWith(q)) return score(1, 'prefix')
  if (cin.includes(q)) return score(2, 'partial')
  if (q.length >= 19 && distance(q, cin, 1) === 1) return score(3, 'fuzzy', 1)
}
