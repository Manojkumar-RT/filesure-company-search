import React from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
export function Select({
  label,
  icon: Icon,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string
  icon: LucideIcon
  value: string
  options: readonly string[]
  placeholder?: string
  onChange: (s: string) => void
}) {
  return (
    <label className={'select ' + (placeholder && value ? 'chosen' : '')}>
      <Icon size={17} />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
