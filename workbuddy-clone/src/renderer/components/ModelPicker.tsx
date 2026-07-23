import { useRef, useState } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import { AddIcon, CheckIcon, ChevronDownIcon, MaxModeIcon } from './icons'

// The real app anchors this popover with floating-ui-react, which auto-flips to open downward
// when there isn't room above the trigger. Our clone has no such library, so at the app's own
// default window size (1200x808 — see main/index.ts) the popover's ~368px height didn't fit
// between the composer's toolbar and the window top, rendering ~40px above the visible window
// and cutting off the Max-mode row and the first model option — found by inspecting the open
// dropdown's actual getBoundingClientRect(), not by eyeballing a screenshot.
const DROPDOWN_MAX_HEIGHT = 368
const DROPDOWN_GAP = 6

// Provider dots use a fixed palette keyed by provider, not that provider's actual brand mark —
// the real app shows each vendor's logo here, but reproducing those (Hy3/GLM/MiniMax/Kimi) would
// mean recreating trademarked logos, which is out of bounds even though the layout/copy isn't.
export const MODEL_OPTIONS = [
  { id: 'Auto', label: 'Auto', provider: null as string | null, costMultiplier: null as number | null },
  { id: 'Hy3', label: 'Hy3', provider: 'hy', badge: '限时免费', costMultiplier: 0.0 },
  { id: 'GLM-5.2', label: 'GLM-5.2', provider: 'glm', badge: '夜间折扣', costMultiplier: 0.79 },
  { id: 'GLM-5.1', label: 'GLM-5.1', provider: 'glm', costMultiplier: 0.79 },
  { id: 'GLM-5v-Turbo', label: 'GLM-5v-Turbo', provider: 'glm', costMultiplier: 0.95 },
  { id: 'MiniMax-M3', label: 'MiniMax-M3', provider: 'minimax', costMultiplier: 0.25 },
  { id: 'Kimi-K3', label: 'Kimi-K3', provider: 'kimi', costMultiplier: 1.62 },
  { id: 'Kimi-K2.7-Code', label: 'Kimi-K2.7-Code', provider: 'kimi', costMultiplier: 0.57 }
]

interface ModelPickerProps {
  value: string
  onChange: (model: string) => void
}

export function ModelPicker({ value, onChange }: ModelPickerProps) {
  const [open, setOpen] = useState(false)
  const [openDown, setOpenDown] = useState(false)
  const [maxMode, setMaxMode] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  useClickOutside(wrapperRef, () => setOpen(false), open)

  function toggleOpen() {
    if (!open && triggerRef.current) {
      const spaceAbove = triggerRef.current.getBoundingClientRect().top
      setOpenDown(spaceAbove < DROPDOWN_MAX_HEIGHT + DROPDOWN_GAP)
    }
    setOpen((v) => !v)
  }

  return (
    <div className="model-picker" ref={wrapperRef}>
      <button type="button" ref={triggerRef} className="picker-toggle" onClick={toggleOpen}>
        <span className="picker-toggle__label">{value}</span>
        <ChevronDownIcon className="picker-toggle__chevron" />
      </button>
      {open && (
        <div className={`model-picker__dropdown${openDown ? ' model-picker__dropdown--down' : ''}`}>
          <label className="model-picker__max-mode">
            <span className="model-picker__max-mode-label">
              <MaxModeIcon /> Max 模式
            </span>
            <input
              role="switch"
              aria-label="Max 模式"
              aria-checked={maxMode}
              className="switch-input"
              type="checkbox"
              checked={maxMode}
              onChange={(e) => setMaxMode(e.target.checked)}
            />
          </label>
          <div className="model-picker__list">
            {MODEL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="model-picker__option"
                onClick={() => {
                  onChange(opt.id)
                  setOpen(false)
                }}
              >
                {opt.provider && <span className={`model-picker__provider-dot model-picker__provider-dot--${opt.provider}`} aria-hidden="true" />}
                <span className="model-picker__option-label">{opt.label}</span>
                {opt.badge && <span className="model-picker__badge">{opt.badge}</span>}
                <span className="model-picker__trailing">
                  {opt.costMultiplier !== null && <span className="model-picker__cost">{opt.costMultiplier.toFixed(2)}x</span>}
                  {opt.id === value && (
                    <span className="model-picker__check">
                      <CheckIcon />
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
          {/* Flat icon+label row with a top divider, not a bordered button — matches WorkBuddy's
              own .footerActionItem (real model-select-content CSS module), which never puts a
              visible border/background box around this row at rest. */}
          <div className="model-picker__footer">
            <button type="button" className="model-picker__custom">
              <AddIcon className="model-picker__custom-icon" />
              <span>配置自定义模型</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
