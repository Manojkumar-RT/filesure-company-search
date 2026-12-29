import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { stateCodes, statuses, type Company } from '../src/company.ts'
const schema = z.strictObject({
  company_number: z.string().regex(/^U\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/),
  name: z.string().min(1),
  old_name: z.string().regex(/^[^;|]*$/),
  state: z.enum(Object.keys(stateCodes)),
  incorporated: z.iso.date(),
  status: z.enum(statuses),
  paid_up_capital_inr: z.string().regex(/^\d+$/).transform(Number).pipe(z.int().nonnegative()),
})
export function validate(csv: string, expected = 600) {
  const [header, ...rows]: string[][] = parse(csv, { bom: true })
  if (JSON.stringify(header) !== JSON.stringify(Object.keys(schema.shape)))
    throw Error('Unexpected CSV header')
  const ids = new Set<string>()
  const companies: Company[] = rows.map((values, i) => {
    const row = 'CSV record ' + (i + 2)
    const fields = values.map((x) => x.trim().replace(/\s+/g, ' '))
    if (fields.some((x, j) => x !== values[j])) console.warn(row, 'Cleaned whitespace')
    const result = schema.safeParse(Object.fromEntries(header.map((key, j) => [key, fields[j]])))
    if (!result.success) throw Error(row + ' ' + result.error.message)
    const {
      company_number: cin,
      name,
      old_name,
      state,
      incorporated: date,
      status,
      paid_up_capital_inr: capital,
    } = result.data
    if (ids.has(cin)) throw Error(row + ' duplicate CIN ' + cin)
    ids.add(cin)
    const expectedClass = name.endsWith(' Private Limited')
      ? 'PTC'
      : name.endsWith(' Limited')
        ? 'PLC'
        : ''
    if (
      cin.slice(6, 8) !== stateCodes[state as keyof typeof stateCodes] ||
      cin.slice(8, 12) !== date.slice(0, 4) ||
      cin.slice(12, 15) !== expectedClass
    )
      throw Error(row + ' inconsistent CIN ' + cin)
    return { cin, name, aliases: old_name ? [old_name] : [], state, date, status, capital }
  })
  if (companies.length !== expected)
    throw Error('Expected ' + expected + ' companies, got ' + companies.length)
  return companies
}
