// Optimal string alignment distance. Adjacent swaps cost one edit.
// Compare only the band in which a result can still be within the limit.
export function distance(a: string, b: string, limit: number) {
  const miss = limit + 1
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > limit || !limit) return miss
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  let older = prev
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(miss)
    row[0] = i
    let min = i
    for (let j = Math.max(1, i - limit); j <= Math.min(i + limit, b.length); j++) {
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + Number(a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], older[j - 2] + 1)
      min = Math.min(min, row[j])
    }
    if (min > limit) return miss
    older = prev
    prev = row
  }
  return Math.min(miss, prev[b.length])
}
