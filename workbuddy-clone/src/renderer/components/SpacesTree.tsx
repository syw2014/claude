import { useState } from 'react'

interface Space {
  name: string
  children?: string[]
}

interface SpacesTreeProps {
  spaces: Space[]
}

export function SpacesTree({ spaces }: SpacesTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggle(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  return (
    <div className="spaces-tree">
      <div className="spaces-tree__header">空间 ({spaces.length})</div>
      {spaces.map((space) => (
        <div key={space.name}>
          <button type="button" onClick={() => toggle(space.name)}>
            {space.name}
          </button>
          {expanded.has(space.name) &&
            space.children?.map((child) => <div key={child} className="spaces-tree__child">{child}</div>)}
        </div>
      ))}
    </div>
  )
}
