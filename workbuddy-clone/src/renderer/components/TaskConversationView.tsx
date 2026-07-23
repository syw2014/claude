// src/renderer/components/TaskConversationView.tsx
import type { AgentEvent } from '../../main/drivers/types'
import type { UserMessageEntry } from '../store/tasksStore'
import { useTasksStore } from '../store/tasksStore'
import { AssistantTurn } from './AssistantTurn'
import { Composer } from './Composer'
import { HistoryIcon, PanelIcon, SearchIcon, ShareIcon } from './icons'
import { UserMessage } from './UserMessage'

type Segment = { kind: 'user'; text: string } | { kind: 'assistant'; events: AgentEvent[] }

// Interleaves activeUserMessages back into the timeline at the point each was sent, splitting
// activeEvents into per-turn slices. Without this, the whole conversation rendered as one
// undifferentiated AssistantTurn with no user messages at all (found by the final
// whole-branch review — UserMessage existed since Task 18 but nothing ever rendered it).
function buildSegments(events: AgentEvent[], userMessages: UserMessageEntry[]): Segment[] {
  const segments: Segment[] = []
  let cursor = 0
  for (const message of userMessages) {
    if (message.beforeIndex > cursor) {
      segments.push({ kind: 'assistant', events: events.slice(cursor, message.beforeIndex) })
    }
    segments.push({ kind: 'user', text: message.text })
    cursor = Math.max(cursor, message.beforeIndex)
  }
  if (cursor < events.length) {
    segments.push({ kind: 'assistant', events: events.slice(cursor) })
  }
  return segments
}

export function TaskConversationView() {
  const activeTaskId = useTasksStore((s) => s.activeTaskId)
  const tasks = useTasksStore((s) => s.tasks)
  const activeEvents = useTasksStore((s) => s.activeEvents)
  const activeUserMessages = useTasksStore((s) => s.activeUserMessages)
  const sendFollowUp = useTasksStore((s) => s.sendFollowUp)

  const task = tasks.find((t) => t.id === activeTaskId)
  if (!task) return null

  const running = task.status === 'running'
  const segments = buildSegments(activeEvents, activeUserMessages)

  return (
    <div className="task-conversation-view">
      <div className="task-conversation-view__header">
        <h1>{task.title}</h1>
        <div className="task-conversation-view__header-icons">
          <button type="button" aria-label="搜索">
            <SearchIcon />
          </button>
          <button type="button" aria-label="分享">
            <ShareIcon />
          </button>
          <button type="button" aria-label="历史记录">
            <HistoryIcon />
          </button>
          <button type="button" aria-label="面板">
            <PanelIcon />
          </button>
        </div>
      </div>
      <div className="task-conversation-view__thread">
        {segments.map((segment, i) =>
          segment.kind === 'user' ? (
            <UserMessage key={i} text={segment.text} />
          ) : (
            <AssistantTurn key={i} events={segment.events} running={running && i === segments.length - 1} />
          )
        )}
      </div>
      <Composer spaces={[]} disabled={running} onSubmit={sendFollowUp} variant="task" />
      <p className="task-conversation-view__disclaimer">内容由 AI 生成，请核实重要信息</p>
    </div>
  )
}
