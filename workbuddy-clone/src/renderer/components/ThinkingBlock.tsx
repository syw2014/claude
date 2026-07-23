import { useState } from 'react'
import { ChevronDownIcon } from './icons'

export function ThinkingBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="thinking-block">
      <button type="button" onClick={() => setOpen((v) => !v)}>
        <span>深度思考</span>
        <ChevronDownIcon className={`thinking-block__chevron${open ? ' thinking-block__chevron--open' : ''}`} />
      </button>
      {open && <p className="thinking-block__text">{text}</p>}
    </div>
  )
}
