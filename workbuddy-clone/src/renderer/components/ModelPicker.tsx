import { useState } from 'react'
import { CheckIcon } from './icons'

export const MODEL_OPTIONS = [
  { id: 'Auto', label: 'Auto', costMultiplier: null as number | null },
  { id: 'Hy3', label: 'Hy3', badge: '限时免费', costMultiplier: 0.0 },
  { id: 'GLM-5.2', label: 'GLM-5.2', badge: '夜间折扣', costMultiplier: 0.79 },
  { id: 'GLM-5.1', label: 'GLM-5.1', costMultiplier: 0.79 },
  { id: 'MiniMax-M3', label: 'MiniMax-M3', costMultiplier: 0.25 },
  { id: 'Kimi-K3', label: 'Kimi-K3', costMultiplier: 1.62 }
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
            Max 模式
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
