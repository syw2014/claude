import { useRef, useState } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import { AddIcon, ChevronDownIcon, FolderIcon, SearchIcon } from './icons'

interface WorkspacePickerProps {
  value: string | null
  spaces: string[]
  onChange: (path: string) => void
}

export function WorkspacePicker({ value, spaces, onChange }: WorkspacePickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = spaces.filter((s) => s.toLowerCase().includes(query.toLowerCase()))
  const wrapperRef = useRef<HTMLDivElement>(null)
  useClickOutside(wrapperRef, () => setOpen(false), open)

  return (
    <div className="workspace-picker" ref={wrapperRef}>
      <button type="button" className="picker-toggle" onClick={() => setOpen((v) => !v)}>
        <span className="picker-toggle__label">{value ?? '选择工作空间'}</span>
        <ChevronDownIcon className="picker-toggle__chevron" />
      </button>
      {open && (
        <div className="workspace-picker__dropdown">
          <div className="workspace-picker__search">
            <SearchIcon />
            <input
              placeholder="搜索工作空间"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {filtered.length === 0 ? (
            <div className="workspace-picker__empty">未找到工作空间</div>
          ) : (
            filtered.map((s) => (
              <button key={s} type="button" onClick={() => { onChange(s); setOpen(false) }}>
                {s}
              </button>
            ))
          )}
          <button type="button" onClick={() => onChange('__new__')}>
            <AddIcon /> 新建工作空间
          </button>
          <button
            type="button"
            onClick={async () => {
              const folder = await window.agentBridge.pickLocalFolder()
              if (folder) { onChange(folder); setOpen(false) }
            }}
          >
            <FolderIcon /> 打开本地文件夹
          </button>
        </div>
      )}
    </div>
  )
}
