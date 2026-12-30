import React, { useState, useMemo, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  MapPin,
  Bookmark,
  ChevronDown,
  CircleHelp,
  ArrowDownWideNarrow,
  X,
  SearchX,
  ListFilter,
} from 'lucide-react'
import companies from './companies.json'
import { states, statuses, matches } from './company.ts'
import { createIndex, search, alphabetical } from './search/search.ts'
import { SCORE_LIMIT } from './search/normalize.ts'
import { initial, useQuery } from './hooks/useQuery.ts'
import { Select } from './components/Controls.tsx'
import { Results } from './components/Results.tsx'
import './style.css'
const index = createIndex(companies)
const samples = [
  'Manthan Logsitics',
  'Everline Foods Pvt Ltd',
  'U91543WB1991PTC100411',
  'Aarohan Infra India',
]
const sorts = [
  'Relevance',
  'Name A–Z',
  'Name Z–A',
  'Newest first',
  'Oldest first',
  'Highest capital',
]
const storageKey = 'registry-saved-v1'
function readSaved(): string[] {
  try {
    const values = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return companies
      .filter((c) => Array.isArray(values) && values.includes(c.cin))
      .map((c) => c.cin)
  } catch {
    return []
  }
}

function App() {
  const { value: v, change, cut } = useQuery()
  const [saved, setSaved] = useState(readSaved)
  const [warning, warn] = useState('')
  const [sort, setSort] = useState('')
  const [limit, setLimit] = useState(20)
  const field = useRef<HTMLInputElement>(null)
  const tips = useRef<HTMLDialogElement>(null)
  const query = v.q.trim()
  const filtered = Boolean(v.state || v.status)
  const { hits, hint, suggestions, similar } = useMemo(() => search(index, query), [query])
  const order = sort || (query ? 'Relevance' : 'Name A–Z')
  const scope = hits.filter((h) => !v.saved || saved.includes(h.company.cin))
  const visible = scope.filter((h) => matches(h.company, v))
  if (order === 'Name A–Z') visible.sort(alphabetical)
  if (order === 'Name Z–A') visible.sort((a, b) => alphabetical(b, a))
  if (order === 'Newest first') visible.sort((a, b) => b.company.date.localeCompare(a.company.date))
  if (order === 'Oldest first') visible.sort((a, b) => a.company.date.localeCompare(b.company.date))
  if (order === 'Highest capital') visible.sort((a, b) => b.company.capital - a.company.capital)
  const alternatives = similar.filter(
    (h) => (!v.saved || saved.includes(h.company.cin)) && matches(h.company, v),
  )
  const total = visible.length
  const [extra, setExtra] = useState(0)
  const fallback = !hits.length && alternatives.length > 0
  const hiddenSimilar = !hits.length && similar.length > 0 && !alternatives.length
  const shown = Math.max(
    fallback ? (alternatives[0].matchedField === 'company_number' ? 5 : 20) : 0,
    extra,
  )
  useEffect(() => {
    setLimit(20)
    setExtra(0)
  }, [v, sort])
  useEffect(() => {
    setSort('')
  }, [query])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !tips.current?.open &&
        !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName ?? '')
      ) {
        e.preventDefault()
        field.current?.focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  function toggle(cin: string) {
    const next = saved.includes(cin) ? saved.filter((x) => x !== cin) : [...saved, cin]
    setSaved(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      warn('Saved only until this page closes.')
    }
  }
  const clear = { state: '', status: '' }
  function retry(q: string) {
    change({ ...initial, q })
    field.current?.focus()
  }
  const title = v.saved ? 'Saved companies' : query || filtered ? 'Search results' : 'All companies'
  const emptySaved = v.saved && !saved.length
  return (
    <>
      <header>
        <div className="wrap nav">
          <a className="brand" href="./" aria-label="FileSure home">
            <img src="/mark.svg" width="34" height="34" alt="" />
            FileSure
          </a>
          <nav>
            <button onClick={() => tips.current?.showModal()}>
              <CircleHelp size={17} />
              Search tips
            </button>
            <button
              className="saved"
              aria-pressed={v.saved}
              onClick={() => change({ ...initial, saved: !v.saved })}
            >
              <Bookmark size={17} fill={v.saved ? 'currentColor' : 'none'} />
              Saved <b>{saved.length}</b>
            </button>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="wrap">
            <h1>Company Search</h1>
            <p>Search 600 companies by current name, former name or CIN.</p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                change({ q: v.q.trim() })
                setSort('')
                field.current?.blur()
              }}
            >
              <div className="field">
                <Search size={22} />
                <input
                  ref={field}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  spellCheck="false"
                  aria-label="Company name, former name or CIN"
                  placeholder="Search by company name or CIN"
                  value={v.q}
                  onChange={(e) => change({ q: e.target.value }, e.target.value === '')}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && !e.nativeEvent.isComposing) change({ q: '' })
                  }}
                />
                {v.q ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      change({ q: '' })
                      field.current?.focus()
                    }}
                  >
                    <X size={19} />
                  </button>
                ) : (
                  <kbd>/</kbd>
                )}
              </div>
              <Select
                label="State"
                icon={MapPin}
                placeholder="All states"
                value={v.state}
                options={states}
                onChange={(state) => change({ state })}
              />
              <Select
                label="Status"
                icon={ListFilter}
                placeholder="All statuses"
                value={v.status}
                options={statuses}
                onChange={(status) => change({ status })}
              />
              <button className="primary">Search</button>
            </form>
            {(cut || v.q.length > SCORE_LIMIT) && (
              <p className="note">
                Long search. Only the first {SCORE_LIMIT} characters are considered.
              </p>
            )}
            {!query && !filtered && !v.saved ? (
              <div className="samples">
                <span>Try</span>
                {samples.map((s) => (
                  <button key={s} onClick={() => retry(s)}>
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <div className="samples active">
                {v.saved && (
                  <button onClick={() => change({ saved: false })}>
                    Saved only <X />
                  </button>
                )}
                {v.state && (
                  <button onClick={() => change({ state: '' })}>
                    {v.state} <X />
                  </button>
                )}
                {v.status && (
                  <button onClick={() => change({ status: '' })}>
                    {v.status} <X />
                  </button>
                )}
                {filtered ? (
                  <button className="link" onClick={() => change(clear)}>
                    Clear filters
                  </button>
                ) : (
                  !v.saved && <span>Search across 600 companies in 10 states</span>
                )}
              </div>
            )}
          </div>
        </section>
        <section className="wrap directory" aria-label="Company results">
          <div className="bar">
            <h2>
              {fallback ? 'Possible matches' : title}{' '}
              <span>{fallback ? alternatives.length : total}</span>
            </h2>
            {total > 1 && (
              <Select
                label="Sort results"
                icon={ArrowDownWideNarrow}
                value={order}
                options={query ? sorts : sorts.slice(1)}
                onChange={setSort}
              />
            )}
          </div>
          <div className="sr" role="status" aria-live="polite">
            {fallback
              ? alternatives.length + ' possible matches. Verify the CIN.'
              : hint ||
                total +
                  (total === 1 ? ' company. ' : ' companies. ') +
                  (scope.length - total) +
                  ' hidden by filters.'}
          </div>
          {warning && <p>{warning}</p>}
          {fallback || hiddenSimilar ? null : total > 0 ? (
            <>
              <Results hits={visible.slice(0, limit)} saved={saved} toggle={toggle} />
              <div className="more">
                Showing {Math.min(limit, total)} of {total} {total === 1 ? 'company' : 'companies'}
                {total > limit && (
                  <button onClick={() => setLimit((n) => n + 20)}>
                    Show more <ChevronDown size={16} />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="empty">
              <SearchX size={32} />
              <h2>
                {hint
                  ? 'Refine your search'
                  : emptySaved
                    ? 'No saved companies yet'
                    : scope.length
                      ? 'No results with these filters'
                      : v.saved && hits.length
                        ? 'No matches in saved companies'
                        : 'No companies found'}
              </h2>
              {hint ? (
                <p>{hint}</p>
              ) : emptySaved ? (
                <p>Use the bookmark beside a company to save it on this device.</p>
              ) : scope.length ? (
                <>
                  <p>
                    {scope.length} {scope.length === 1 ? 'match is' : 'matches are'} hidden by your
                    filters.
                  </p>
                  <button className="primary" onClick={() => change(clear)}>
                    {scope.length === 1 ? 'Show match' : 'Show all ' + scope.length + ' matches'}
                  </button>
                </>
              ) : v.saved && hits.length ? (
                <button className="primary" onClick={() => change({ saved: false })}>
                  See all matches
                </button>
              ) : (
                <>
                  <p>Check the spelling, try fewer words or use the last six digits of the CIN.</p>
                  {suggestions.length > 0 && <strong>Did you mean</strong>}
                  <div className="samples">
                    {(suggestions.length ? suggestions : samples.slice(1, 3)).map((s) => (
                      <button key={s} onClick={() => retry(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <button className="link" onClick={() => retry('')}>
                Browse all companies
              </button>
            </div>
          )}
          {alternatives.length > 0 && (
            <div className="similar">
              {!fallback && !shown && (
                <button className="link" onClick={() => setExtra(20)}>
                  Show {alternatives.length} lower-similarity{' '}
                  {alternatives.length === 1 ? 'match' : 'matches'}
                </button>
              )}
              {shown > 0 && (
                <>
                  {!fallback && (
                    <h2>
                      Other possible matches <span>{alternatives.length}</span>
                    </h2>
                  )}
                  <p>
                    {fallback ? 'No close match. ' : ''}Showing spelling similarities of 30% or
                    more, closest first. Check the full CIN before choosing.
                  </p>
                  {fallback && suggestions.length > 0 && (
                    <div className="samples">
                      <span>Did you mean</span>
                      {suggestions.map((s) => (
                        <button key={s} onClick={() => retry(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  <Results hits={alternatives.slice(0, shown)} saved={saved} toggle={toggle} />
                  <div className="more">
                    Showing {Math.min(shown, alternatives.length)} of {alternatives.length}
                    {shown < alternatives.length && (
                      <button onClick={() => setExtra(shown + 20)}>
                        Show more possible matches
                      </button>
                    )}
                    {!fallback && (
                      <button onClick={() => setExtra(0)}>Hide possible matches</button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          {hiddenSimilar && (
            <button className="link" onClick={() => change({ ...clear, saved: false })}>
              Show {similar.length} possible matches outside this selection
            </button>
          )}
        </section>
      </main>
      <footer className="wrap">
        Demo directory · 600 fictional companies across 10 states · 90 former names
      </footer>
      <dialog ref={tips} aria-labelledby="tips">
        <button
          className="close"
          aria-label="Close search tips"
          onClick={() => tips.current?.close()}
        >
          <X />
        </button>
        <h2 id="tips">Search tips</h2>
        <p>Search 600 fictional companies across 10 states. Select an example to try it.</p>
        {[
          'A spelling mistake',
          'A former name',
          'A company number (CIN)',
          'Similar registered names',
        ].map((label, i) => (
          <div key={label}>
            {label}
            <button
              className="link"
              onClick={() => {
                tips.current?.close()
                retry(samples[i])
              }}
            >
              {samples[i]}
            </button>
          </div>
        ))}
        <p>
          Use a state or status to narrow results. Check the full CIN before choosing between
          similar names.
        </p>
        <p>
          Press <kbd>/</kbd> to focus search or <kbd>Esc</kbd> in the field to clear it. Bookmarks
          stay on this device.
        </p>
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
