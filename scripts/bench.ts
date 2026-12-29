import companies from '../src/companies.json' with { type: 'json' }
import { createIndex, search } from '../src/search/search.ts'
const start = performance.now()
const index = createIndex(companies)
console.log('Cold index (ms)', (performance.now() - start).toFixed(2))
for (const q of [
  'U91543WB1991PTC100411',
  'U91543WB1991PTC100412',
  'ma',
  'Manthan Logsitics',
  'Everline Foods Pvt Ltd',
  'unrecognizable',
  'Z'.repeat(10000),
  'India',
  'PTC',
]) {
  const times = Array.from({ length: 100 }, () => {
    const t = performance.now()
    search(index, q)
    return performance.now() - t
  }).sort((a, b) => a - b)
  console.log(
    q.slice(0, 25),
    'median / p95 / max ms',
    ...[49, 94, 99].map((i) => times[i].toFixed(2)),
  )
}
