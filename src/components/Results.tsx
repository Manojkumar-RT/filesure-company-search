import React, { useState } from 'react'
import { Bookmark, Building2, Check, Copy } from 'lucide-react'
import type { Hit } from '../search/search.ts'
import type { Range } from '../search/highlight.ts'
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
function Mark({ text, ranges = [] }: { text: string; ranges?: Range[] }) {
  let cursor = 0
  const chunks = ranges.map(([a, b]) => {
    const before = text.slice(cursor, a)
    cursor = b
    return (
      <React.Fragment key={a}>
        {before}
        <mark>{text.slice(a, b)}</mark>
      </React.Fragment>
    )
  })
  return (
    <>
      {chunks}
      {text.slice(cursor)}
    </>
  )
}
function CopyCIN({ cin }: { cin: string }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(cin)
      setMessage('Copied')
    } catch {
      setMessage('Select CIN to copy')
    }
    setTimeout(() => setMessage(''), 2200)
  }
  return (
    <button className="copy" aria-label={'Copy CIN ' + cin} title="Copy CIN" onClick={copy}>
      {message === 'Copied' ? <Check /> : <Copy />}
      <span role="status">{message}</span>
    </button>
  )
}
type Props = { hits: Hit[]; saved: string[]; toggle: (id: string) => void }
export function Results({ hits, saved, toggle }: Props) {
  return (
    <div className="results">
      <div className="grid labels" aria-hidden="true">
        <span>Company name &amp; CIN</span>
        <span>State</span>
        <span>Status</span>
        <span>Incorporated</span>
        <span>Paid-up capital</span>
      </div>
      <ul>
        {hits.map(
          ({ company: c, matchedAlias, matchedField, matchType, similarity, highlightRanges }) => {
            const pinned = saved.includes(c.cin)
            const isId = matchedField === 'company_number'
            return (
              <li className="grid row" key={c.cin}>
                <div className="identity">
                  <span className="building">
                    <Building2 size={21} strokeWidth={1.7} />
                  </span>
                  <div>
                    <h3>
                      <Mark text={c.name} ranges={matchedField === 'name' ? highlightRanges : []} />
                    </h3>
                    <div className="cin">
                      <code>
                        <Mark text={c.cin} ranges={isId ? highlightRanges : []} />
                      </code>
                      <CopyCIN cin={c.cin} />
                    </div>
                    {c.aliases.map((a) => (
                      <div className="former" key={a}>
                        Formerly{' '}
                        <Mark text={a} ranges={matchedAlias === a ? highlightRanges : []} />
                      </div>
                    ))}
                    {similarity !== undefined && (
                      <div className="approx">
                        {Math.floor(similarity)}% {isId ? 'CIN' : 'name'} similarity
                        {matchedAlias ? ' · Former name' : ''} · Verify CIN
                      </div>
                    )}
                    {matchType === 'fuzzy' && (
                      <div className="approx">
                        {isId ? 'Possible CIN match · Verify the number' : 'Similar spelling'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="state">{c.state}</div>
                <div className="status">
                  <span data-status={c.status}>{c.status}</span>
                </div>
                <div className="date">
                  <small>Incorporated </small>
                  {date.format(new Date(c.date))}
                </div>
                <div className="capital">
                  <small>Paid-up capital </small>
                  {rupees.format(c.capital)}
                </div>
                <button
                  type="button"
                  className="bookmark"
                  onClick={() => toggle(c.cin)}
                  aria-label={(pinned ? 'Remove ' : 'Save ') + c.name + ' ' + c.cin}
                  aria-pressed={pinned}
                  title={pinned ? 'Remove from saved' : 'Save company'}
                >
                  <Bookmark size={19} fill={pinned ? 'currentColor' : 'none'} />
                </button>
              </li>
            )
          },
        )}
      </ul>
    </div>
  )
}
