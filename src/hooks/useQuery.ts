import { useState, useEffect } from 'react'
import { states, statuses } from '../company.ts'
import { bounded, INPUT_LIMIT } from '../search/normalize.ts'
export type Query = { q: string; state: string; status: string; saved: boolean }
export const initial: Query = { q: '', state: '', status: '', saved: false }
function read() {
  const params = new URLSearchParams(location.search)
  return {
    q: bounded(params.get('q') ?? ''),
    state: states.find((x) => x === params.get('state')) ?? '',
    status: statuses.find((x) => x === params.get('status')) ?? '',
    saved: params.get('saved') === '1',
  }
}
export function useQuery() {
  const [value, set] = useState(read)
  const [cut, setCut] = useState(false)
  useEffect(() => {
    function back() {
      set(read())
      setCut(false)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  function change(patch: Partial<Query>, commit = true) {
    const next = { ...value, ...patch }
    if (patch.q !== undefined) {
      setCut(next.q.length > INPUT_LIMIT)
      next.q = bounded(next.q)
    }
    set(next)
    if (commit) {
      const params = new URLSearchParams()
      for (const [key, v] of Object.entries(next)) if (v) params.set(key, v === true ? '1' : v)
      const url = location.pathname + (params.size ? '?' + params : '')
      if (url !== location.pathname + location.search) history.pushState(null, '', url)
    }
  }
  return { value, change, cut }
}
