import { it, expect } from 'vitest'
import companies from '../src/companies.json'
import { compare } from '../src/search/similar.ts'
import { createIndex, search } from '../src/search/search.ts'

const index = createIndex(companies)

const run = (q: string) => search(index, q)

// Test 1: Check minimum 30% similarity
it('includes the 30% boundary but rejects lower scores', () => {
  expect(compare('abcdefghij', 'abcxxxxxxx')?.similarity)
    .toBe(30)

  expect(compare('abcdefghij', 'abxxxxxxxx'))
    .toBeUndefined()

  expect(
    run('manqqqqqqq').similar.some(
      (h) =>
        h.similarity === 30 &&
        h.company.name.startsWith('Manthan')
    )
  ).toBe(true)
})

// Test 2: Check badly misspelled company names
it('shows badly damaged current names and aliases', () => {
  const result = run('Mxxthxx Lxxixxxxx')

  expect(result.hits).toHaveLength(0)

  expect(result.similar[0].similarity)
    .toBe(31.25)

  expect(result.similar[0].company.name)
    .toContain('Manthan Logistics')

  expect(run('Evrln Fods').similar[0].matchedAlias)
    .toBe('Everline Foods Pvt Ltd')
})

// Test 3: Check incorrect company numbers
it('keeps exact IDs unique and labels distant IDs', () => {
  expect(
    run('U91543WB1991PTC100411').similar
  ).toHaveLength(0)

  const result = run('U91543WB1991PTC100499').similar[0]

  expect(result.company.cin)
    .toBe('U91543WB1991PTC100411')

  expect(result.matchedField)
    .toBe('company_number')

  expect(result.matchType)
    .toBe('similar')
})

// Test 4: Check ranking and duplicate prevention
it('keeps weak matches distinct, descending and unique', () => {
  const { hits, similar } = run('Manthan Logsitics')

  expect(hits.length).toBe(7)

  expect(similar.length).toBeGreaterThan(0)

  const ids = [...hits, ...similar].map(
    (h) => h.company.cin
  )

  expect(new Set(ids).size).toBe(ids.length)

  expect(
    similar.every(
      (h, i) =>
        h.similarity! >= 30 &&
        (!i || h.similarity! <= similar[i - 1].similarity!)
    )
  ).toBe(true)
})

// Test 5: Check invalid and extremely long inputs
it('protects empty, short and oversized searches', () => {
  for (const query of [
    '',
    'li',
    'pvt ltd',
    '💬',
    'x'.repeat(5000),
    'Xyzqwerty999',
  ]) {
    expect(run(query).similar).toHaveLength(0)
  }
})