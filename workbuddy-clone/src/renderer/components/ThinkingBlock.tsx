import { useState } from 'react'

export function ThinkingBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="thinking-block">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        深度思考 <span>{open ? '⌃' : '⌄'}</span>
      </button>
      {open && <p className="thinking-block__text">{text}</p>}
    </div>
  )
}
