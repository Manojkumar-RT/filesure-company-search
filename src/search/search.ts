import { findSimilar } from './similar.ts'
import type { Company } from '../company.ts'
import { bounded, normalize, SCORE_LIMIT } from './normalize.ts'
import { rankName, rankNumber, tolerance, type MatchType } from './rank.ts'
import { distance } from './distance.ts'
import { ranges, type Range } from './highlight.ts'
export type Hit = {
  company: Company
  similarity?: number
  rank: number
  matchType: MatchType
  editDistance: number
  matchedField: 'name' | 'old_name' | 'company_number'
  matchedAlias?: string
  highlightRanges: Range[]
}
export function createIndex(companies: Company[]) {
  return companies.map((company) => ({
    company,
    names: [company.name, ...company.aliases].map(normalize),
  }))
}
export type Index = ReturnType<typeof createIndex>
export const alphabetical = (a: Hit, b: Hit) =>
  a.company.name.localeCompare(b.company.name, 'en') || a.company.cin.localeCompare(b.company.cin)
export function search(index: Index, input: string) {
  const raw = bounded(input.trim(), SCORE_LIMIT)
  const q = normalize(raw)
  const number =
    /^\d+$|\d.*\d|^(?:cin)?(?:u|ptc|plc)\d/i.test(q.joined) || ['ptc', 'plc'].includes(q.joined)
  const id = q.joined.toUpperCase().replace(/^CIN/, '')
  const hits: Hit[] = []
  const suggestions: string[] = []
  const similar: Hit[] = []
  let hint = ''
  if (raw && !q.joined) hint = 'Enter a company name or CIN using letters or numbers.'
  else if (raw && number && id.length < 3) hint = 'Enter at least 3 characters of the CIN.'
  else if (raw && q.joined.length < 2) hint = 'Type at least 2 letters to search by name.'
  else if (raw && q.core === 'india') hint = 'Add a company name alongside India.'
  else if (raw && !q.core) hint = 'Add a distinctive name before the legal suffix.'
  if (hint) return { hits, suggestions, hint, similar }
  const idQuery = number ? normalize(id) : null
  const cache = new Map<string, number>()
  function edits(a: string, b: string) {
    const key = a + ' ' + b
    if (!cache.has(key)) cache.set(key, distance(a, b, tolerance(a)))
    return cache.get(key)!
  }
  for (const { company, names } of index) {
    const base: Hit = {
      company,
      matchedField: 'name',
      matchType: 'all',
      editDistance: 0,
      rank: 0,
      highlightRanges: [],
    }
    if (!raw) {
      hits.push(base)
      continue
    }
    if (number) {
      const s = rankNumber(id, company.cin)
      if (s && idQuery) {
        const pos = company.cin.indexOf(id)
        const highlightRanges: Range[] =
          pos < 0 ? ranges(company.cin, idQuery, true) : [[pos, pos + id.length]]
        hits.push({ ...base, ...s, matchedField: 'company_number', highlightRanges })
        if (s.matchType === 'exact') return { hits, suggestions, hint, similar }
      }
      continue
    }
    let best: Hit | undefined
    for (const [i, n] of names.entries()) {
      const s = rankName(q, n, i > 0, edits)
      if (!s || (best && best.rank <= s.rank)) continue
      best = {
        ...base,
        ...s,
        matchedField: i ? 'old_name' : 'name',
        matchedAlias: i ? n.raw : undefined,
        highlightRanges: ranges(n.raw, q, s.matchType === 'fuzzy'),
      }
    }
    if (best) hits.push(best)
  }
  hits.sort((a, b) => a.rank - b.rank || a.editDistance - b.editDistance || alphabetical(a, b))
  if (raw)
    similar.push(
      ...findSimilar(index, q, number ? id : undefined, new Set(hits.map((h) => h.company.cin))),
    )
  if (!hits.length && !number && q.core.length >= 4 && q.core.length <= 45) {
    const cores = new Set(index.flatMap((r) => r.names.map((n) => n.core)))
    const limit = Math.min(4, Math.floor(q.core.length * 0.32))
    const close = [...cores]
      .map((name) => ({ name, d: distance(name, q.core, limit) }))
      .filter((x) => x.d <= limit)
      .sort((a, b) => a.d - b.d || a.name.localeCompare(b.name))
    suggestions.push(
      ...close.slice(0, 3).map((x) => x.name.replace(/\b[a-z]/g, (c) => c.toUpperCase())),
    )
  }
  return { hits, suggestions, hint, similar }
}
