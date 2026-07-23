import { useState } from 'react'

interface ToolCallCardProps {
  label: string
  args: Record<string, unknown>
}

export function ToolCallCard({ label, args }: ToolCallCardProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="tool-call-card">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        <span>🔍</span> {label} <span>{open ? '⌃' : '⌄'}</span>
      </button>
      {open && <pre className="tool-call-card__args">{JSON.stringify(args, null, 2)}</pre>}
    </div>
  )
}
