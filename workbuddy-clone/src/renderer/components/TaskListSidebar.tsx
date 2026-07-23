import type { TaskRecord } from '../../main/taskStore'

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
  return (
    <div className="task-list-sidebar">
      <div className="task-list-sidebar__header">任务 ({tasks.length})</div>
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onOpenTask(task.id)} className="task-list-sidebar__item">
          {task.title} <span className="task-list-sidebar__time">{relativeTime(task.createdAt)}</span>
        </button>
      ))}
    </div>
  )
}
