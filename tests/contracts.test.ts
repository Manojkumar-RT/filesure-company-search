import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { validate } from '../scripts/validate.ts'
import companies from '../src/companies.json'
import { states, statuses, matches } from '../src/company.ts'
import { normalize, bounded } from '../src/search/normalize.ts'
import { createIndex, search } from '../src/search/search.ts'
import { distance } from '../src/search/distance.ts'
const idx = createIndex(companies)
const run = (q: string) => search(idx, q)
const csv = readFileSync('data/companies.csv', 'utf8')
it('validates all rows and rejects schema drift, invalid dates and duplicate CINs', () => {
  expect(validate(csv)).toEqual(companies)
  for (const invalid of [
    csv.replace('old_name', 'old'),
    csv.replace('2023-07-22', '2023-02-30'),
    csv.replace('U26441RJ1988PLC100137', 'U63241UP2023PTC100000'),
    csv.replace('14200000', '-2'),
  ])
    expect(() => validate(invalid)).toThrow()
})
it('retrieves every unique CIN exactly', () => {
  for (const c of companies) expect(run(c.cin).hits.map((h) => h.company.cin)).toEqual([c.cin])
}, 20000)
it('preserves every exact registered name including ties', () => {
  for (const name of new Set(companies.map((c) => c.name))) {
    const ids = companies
      .filter((c) => c.name === name)
      .map((c) => c.cin)
      .sort()
    expect(
      run(name)
        .hits.slice(0, ids.length)
        .map((h) => h.company.cin)
        .sort(),
    ).toEqual(ids)
  }
}, 20000)
it('retrieves all former names and a typo for each', () => {
  for (const c of companies)
    for (const alias of c.aliases) {
      for (const input of [alias, alias.slice(0, 2) + 'z' + alias.slice(3)]) {
        const h = run(input).hits.find((x) => x.company.cin === c.cin)
        expect(h?.matchedAlias, input).toBe(alias)
      }
    }
}, 20000)
it('verifies counts for all 40 filters', () => {
  const counts = [
    [42, 4, 11, 13],
    [32, 12, 11, 12],
    [35, 10, 10, 7],
    [29, 12, 6, 5],
    [32, 9, 7, 12],
    [36, 12, 7, 10],
    [35, 7, 5, 5],
    [24, 5, 9, 7],
    [40, 13, 10, 7],
    [34, 7, 9, 7],
  ]
  states.forEach((state, i) =>
    statuses.forEach((status, j) =>
      expect(companies.filter((c) => matches(c, { state, status }))).toHaveLength(counts[i][j]),
    ),
  )
})
it('keeps punctuation and normalized token offsets tied to original names', () => {
  expect(normalize('  Aarohan  Infra (INDIA) Pvt. Ltd. ').key).toBe(
    'aarohan infra india private limited',
  )
  const h = run('Chemicals Aarohan').hits[0]
  expect(h.highlightRanges.map(([a, b]) => h.company.name.slice(a, b))).toEqual([
    'Aarohan',
    'Chemicals',
  ])
})
it('computes bounded edit costs', () => {
  for (const [a, b] of [
    ['abcd', 'abdc'],
    ['abcd', 'acd'],
    ['abcd', 'abcde'],
    ['abcd', 'abce'],
  ])
    expect(distance(a, b, 1)).toBe(1)
  expect(distance('abc', 'xyz', 1)).toBe(2)
})
it('guards untrusted and overlong inputs', () => {
  expect(run('   ').hits).toHaveLength(600)
  for (const input of [
    'pvt ltd',
    'India',
    'X',
    '💬',
    '..#',
    '[.*]',
    'constructor',
    '<script>alert(1)</script>',
    "' OR 1=1 --",
    'S'.repeat(10000),
  ])
    expect(run(input).hits, input).toHaveLength(0)
  expect(bounded('Z'.repeat(5000))).toHaveLength(500)
  expect(run('Taranxxx Infra').suggestions).toContain('Tarangini Infra')
})
it('avoids common legal prefix noise and handles compact suffixes', () => {
  for (const input of ['li', 'pri']) expect(run(input).hits).toHaveLength(0)
  expect(run('JaldharaLogisticsPvtLtd').hits[0].company.cin).toBe('U70611TG2018PTC112467')
  expect(run('ManthanLogsitics').hits[0].company.name).toMatch(/^Manthan Logistics/)
})
it('retains controls for a true zero and a near miss', () => {
  expect(run('Xyzqwerty999').suggestions).toHaveLength(0)
  expect(run('Manthan Logsitics').hits[0].company.name).not.toContain('India')
  expect(run('Taranxxx Infra').hits).toHaveLength(0)
})
