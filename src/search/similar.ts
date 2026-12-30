import { distance } from './distance.ts'
import type { Name } from './normalize.ts'
import type { Hit, Index } from './search.ts'

export const MIN_SIMILARITY = 30

// Calculate eligibility before rounding the percentage for display.
export function compare(a: string, b: string) {
  const length = Math.max(a.length, b.length)
  if (!length) return
  const budget = Math.floor((length * (100 - MIN_SIMILARITY)) / 100)
  if (Math.abs(a.length - b.length) > budget) return
  const edits = distance(a, b, budget)
  if (edits <= budget) return { editDistance: edits, similarity: (100 * (length - edits)) / length }
}

export function findSimilar(index: Index, q: Name, id: string | undefined, excluded: Set<string>) {
  const key = id ?? q.core.replaceAll(' ', '')
  if (
    id !== undefined
      ? !(/^U?[A-Z0-9]{17,22}$/.test(id) && /\d{3}/.test(id))
      : key.length < 4 || key.length > 45 || /[<>]/.test(q.raw)
  )
    return []
  const cache = new Map<string, ReturnType<typeof compare>>()
  function lookup(term: string) {
    if (!cache.has(term)) cache.set(term, compare(key, term))
    return cache.get(term)
  }
  const results: Hit[] = []
  for (const { company, names } of index) {
    if (excluded.has(company.cin)) continue
    let best: Hit | undefined
    for (const [i, name] of names.entries()) {
      const terms = id ? [company.cin] : [name.core.replaceAll(' ', '')]
      // A lone misspelled word may describe just the brand or industry.
      if (!id && !q.core.includes(' '))
        terms.push(...name.core.split(' ').filter((t) => t !== 'india'))
      for (const term of terms) {
        const score = lookup(term)
        if (!score || score.similarity <= (best?.similarity ?? 0)) continue
        best = {
          company,
          ...score,
          matchedField: id ? 'company_number' : i ? 'old_name' : 'name',
          matchedAlias: i ? name.raw : undefined,
          matchType: 'similar',
          rank: 100 - score.similarity,
          highlightRanges: [],
        }
      }
      if (id) break
    }
    if (best) results.push(best)
  }
  return results.sort(
    (a, b) =>
      a.rank - b.rank ||
      Number(!!a.matchedAlias) - Number(!!b.matchedAlias) ||
      a.company.name.localeCompare(b.company.name, 'en') ||
      a.company.cin.localeCompare(b.company.cin),
  )
}
