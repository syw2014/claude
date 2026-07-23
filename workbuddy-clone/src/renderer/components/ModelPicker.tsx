import { useState } from 'react'
import { CheckIcon, MaxModeIcon } from './icons'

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
  const [maxMode, setMaxMode] = useState(false)

  return (
    <div className="model-picker">
      <button type="button" className="picker-toggle" onClick={() => setOpen((v) => !v)}>
        {value} ⌄
      </button>
      {open && (
        <div className="model-picker__dropdown">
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
              <span>{opt.label}</span>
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
          <button type="button" className="model-picker__custom">配置自定义模型</button>
        </div>
      )}
    </div>
  )
}
