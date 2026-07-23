import { useRef, useState } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import { ChevronDownIcon } from './icons'

interface PermissionToggleProps {
  value: 'sandboxed' | 'full_access'
  onChange: (mode: 'sandboxed' | 'full_access') => void
}

export function PermissionToggle({ value, onChange }: PermissionToggleProps) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  useClickOutside(wrapperRef, () => setOpen(false), open)

  return (
    <div className="permission-toggle" ref={wrapperRef}>
      <button type="button" className="picker-toggle" onClick={() => setOpen((v) => !v)}>
        <span className="picker-toggle__label">{value === 'sandboxed' ? '默认权限' : '完全访问'}</span>
        <ChevronDownIcon className="picker-toggle__chevron" />
      </button>
      {open && (
        <div className="permission-toggle__dropdown">
          <p>当前为默认权限，所有操作都会在安全沙箱约束内进行，超出范围会请求你的允许。</p>
          <label>
            允许完全访问
            <input
              role="switch"
              aria-label="允许完全访问"
              aria-checked={value === 'full_access'}
              className="switch-input"
              type="checkbox"
              checked={value === 'full_access'}
              onChange={(e) => onChange(e.target.checked ? 'full_access' : 'sandboxed')}
            />
          </label>
        </div>
      )}
    </div>
  )
}
