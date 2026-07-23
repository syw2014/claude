// src/renderer/components/TaskConversationView.tsx
import { AssistantTurn } from './AssistantTurn'
import { Composer } from './Composer'
import { useTasksStore } from '../store/tasksStore'

export function TaskConversationView() {
  const activeTaskId = useTasksStore((s) => s.activeTaskId)
  const tasks = useTasksStore((s) => s.tasks)
  const activeEvents = useTasksStore((s) => s.activeEvents)
  const sendFollowUp = useTasksStore((s) => s.sendFollowUp)

  const task = tasks.find((t) => t.id === activeTaskId)
  if (!task) return null

  const running = task.status === 'running'

  return (
    <div className="task-conversation-view">
      <h1>{task.title}</h1>
      <div className="task-conversation-view__thread">
        <AssistantTurn events={activeEvents} running={running} />
      </div>
      <Composer spaces={[]} disabled={running} onSubmit={sendFollowUp} />
      <p className="task-conversation-view__disclaimer">内容由 AI 生成，请核实重要信息</p>
    </div>
  )
}
