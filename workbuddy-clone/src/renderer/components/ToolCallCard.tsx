import { useState } from 'react'
import { ChevronDownIcon, SearchIcon } from './icons'

interface ToolCallCardProps {
  label: string
  args: Record<string, unknown>
}

export function ToolCallCard({ label, args }: ToolCallCardProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="tool-call-card">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        <SearchIcon className="tool-call-card__icon" />
        <span>{label}</span>
        <ChevronDownIcon className={`tool-call-card__chevron${open ? ' tool-call-card__chevron--open' : ''}`} />
      </button>
      {open && <pre className="tool-call-card__args">{JSON.stringify(args, null, 2)}</pre>}
    </div>
  )
}
