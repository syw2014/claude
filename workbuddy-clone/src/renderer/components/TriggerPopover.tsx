interface TriggerPopoverProps {
  mode: 'mention' | 'command'
  items: string[]
  onSelect: (item: string) => void
}

export function TriggerPopover({ mode, items, onSelect }: TriggerPopoverProps) {
  return (
    <div role="listbox" aria-label={mode === 'mention' ? '引用文件' : '调用技能与指令'} className="trigger-popover">
      {items.length === 0 ? (
        <div className="trigger-popover__empty">没有匹配项</div>
      ) : (
        items.map((item) => (
          <button key={item} type="button" className="trigger-popover__item" onClick={() => onSelect(item)}>
            {item}
          </button>
        ))
      )}
    </div>
  )
}
