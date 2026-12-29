import { it, expect } from 'vitest'
import companies from '../src/companies.json'
import { createIndex, search } from '../src/search/search.ts'
import { matches } from '../src/company.ts'
const index = createIndex(companies)
const run = (q: string) => search(index, q).hits
const cases: [string, number, string?][] = [
  ['Udayan Infra Limited', 104521],
  ['Aarohan Packaging India Limited', 108905],
  ['tarangini infra', 109179],
  ['CHANDIKA INFRA', 110960],
  ['Jaldhara Logistics Pvt Ltd', 112467],
  ['Aarohan Chemicals India Pvt. Ltd.', 113152],
  ['EverlineHealthcare', 114933],
  ['Westbrooke-Electricals', 115344],
  ['Foods Vasundhra', 116851],
  ['Falconry Chemicals Ltd', 117399],
  ['Everline Infra India Pvt Ltd', 117947],
  ['Tarangni Infra', 109179],
  ['Jalhdara Logistics', 112467],
  ['Vasundhara Foods', 116851],
  ['Falconry Chemcials', 117399],
  ['Westbrooke Electrcials', 115344],
  ['Sahyadriya Logstics', 100959],
  ['Everline Foods Pvt Ltd', 100411, 'old_name'],
  ['Vasundhra Trading Private Limited', 110960, 'old_name'],
  ['Parvatiya Logistics Private Limited', 111097, 'old_name'],
  ['Rangoliya Packaging', 123153, 'old_name'],
  ['Everline Trading Pvt Ltd', 141511, 'old_name'],
  ['Sahyadriya Software', 150827, 'old_name'],
  ['Harbourly Infra Ltd', 154115, 'old_name'],
  ['Yashodeep Logistics', 158225, 'old_name'],
  ['U91543WB1991PTC100411', 100411, 'company_number'],
  ['u91543-wb-1991-ptc-100411', 100411, 'company_number'],
  ['PTC157129', 157129, 'company_number'],
  ['RJ1988PLC', 100137, 'company_number'],
  ['U91543WB1991PTC100412', 100411, 'company_number'],
]
it.each(cases)('top 1 for %s', (q, id, field = 'name') => {
  const top = run(q)[0]
  expect(top.company.cin).toEqual(companies.find((c) => c.cin.endsWith(String(id)))!.cin)
  expect(top.matchedField).toBe(field)
  if (field === 'old_name') expect(top.matchedAlias).toBe(top.company.aliases[0])
  if (q.endsWith('100412')) expect(top.matchType).toBe('fuzzy')
})
it('typo top 3 are all Manthan Logistics', () => {
  const top = run('Manthan Logsitics').slice(0, 3)
  expect(top).toHaveLength(3)
  for (const h of top) expect(h.company.name).toMatch(/^Manthan Logistics/)
})
it('both India forms in top 3', () => {
  expect(
    run('Aarohan Infra India')
      .slice(0, 3)
      .map((h) => h.company.cin.slice(-6)),
  ).toEqual(expect.arrayContaining(['123427', '161102']))
})
it('same name, state and status', () => {
  expect(
    run('Manthan Logistics Private Limited')
      .filter((h) => matches(h.company, { state: 'Telangana', status: 'Active' }))
      .map((h) => h.company.cin.slice(-6))
      .sort(),
  ).toEqual(['100685', '157129'])
})
it('current and former collisions', () => {
  const top = run('Aarohan Foods Pvt Ltd').slice(0, 4)
  expect(top.map((h) => h.matchedField)).toEqual(['name', 'name', 'old_name', 'old_name'])
  expect(top.map((h) => h.company.cin.slice(-6)).sort()).toEqual([
    '124112',
    '152471',
    '168500',
    '178638',
  ])
})
