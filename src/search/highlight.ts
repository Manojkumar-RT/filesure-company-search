import { canonical, type Name } from './normalize.ts'
import { distance } from './distance.ts'
import { tolerance } from './rank.ts'
export type Range = [number, number]
// Coordinates refer to the original ASCII registry text, never the normalized key.
export function ranges(raw: string, q: Name, fuzzy: boolean): Range[] {
  if (q.compactKey === raw.toLowerCase().replace(/[^a-z0-9]/g, '')) return [[0, raw.length]]
  const letters = [...raw.matchAll(/[a-z0-9]/gi)]
  const start = letters
    .map((m) => m[0])
    .join('')
    .toLowerCase()
    .indexOf(q.joined)
  if (start >= 0 && q.joined)
    return [[letters[start].index, letters[start + q.joined.length - 1].index + 1]]
  const result: Range[] = []
  for (const m of raw.matchAll(/[a-z0-9]+/gi)) {
    const word = m[0].toLowerCase()
    const token = q.tokens.find((t) => canonical(word) === t || word.startsWith(t))
    if (token)
      result.push([m.index, m.index + (word.startsWith(token) ? token.length : word.length)])
    else if (fuzzy) {
      const typo = q.tokens.find((t) => distance(t, word, tolerance(t)) <= tolerance(t))
      if (typo) {
        let i = 0,
          j = 0
        while (i < word.length && word[i] === typo[i]) i++
        while (j < word.length - i && word.at(-1 - j) === typo.at(-1 - j)) j++
        if (i) result.push([m.index, m.index + i])
        if (j) result.push([m.index + word.length - j, m.index + word.length])
      }
    }
  }
  return result
}
