import { useState } from 'react'
import type { TaskRecord } from '../../main/taskStore'

const VISIBLE_COUNT = 5

interface TaskListSidebarProps {
  tasks: TaskRecord[]
  onOpenTask: (id: string) => void
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  return `${Math.floor(hours / 24)}天前`
}

export function TaskListSidebar({ tasks, onOpenTask }: TaskListSidebarProps) {
  const [expanded, setExpanded] = useState(false)
  const visibleTasks = expanded ? tasks : tasks.slice(0, VISIBLE_COUNT)
  const hiddenCount = tasks.length - visibleTasks.length

  return (
    <div className="task-list-sidebar">
      <div className="task-list-sidebar__header">任务 ({tasks.length})</div>
      {visibleTasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onOpenTask(task.id)} className="task-list-sidebar__item">
          {task.title} <span className="task-list-sidebar__time">{relativeTime(task.createdAt)}</span>
        </button>
      ))}
      {hiddenCount > 0 && (
        <button type="button" className="task-list-sidebar__more" onClick={() => setExpanded(true)}>
          查看更多 ({hiddenCount})
        </button>
      )}
    </div>
  )
}
