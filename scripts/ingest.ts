import { readFileSync, writeFileSync } from 'node:fs'
import { validate } from './validate.ts'
const companies = validate(readFileSync('data/companies.csv', 'utf8'))
writeFileSync('src/companies.json', JSON.stringify(companies, null, 2) + '\n')
console.log(
  'Validated',
  companies.length,
  'companies,',
  new Set(companies.map((c) => c.name)).size,
  'names,',
  companies.filter((c) => c.aliases.length).length,
  'former names',
)
