import type { TaskRecord } from '../../main/taskStore'

interface TaskListSidebarProps {
  tasks: TaskRecord[]
  onOpenTask: (id: string) => void
}

export function TaskListSidebar({ tasks, onOpenTask }: TaskListSidebarProps) {
  return (
    <div className="task-list-sidebar">
      <div className="task-list-sidebar__header">任务 ({tasks.length})</div>
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onOpenTask(task.id)} className="task-list-sidebar__item">
          {task.title}
        </button>
      ))}
    </div>
  )
}
