import { create } from 'zustand'
import type { TaskRecord } from '../../main/taskStore'
import type { AgentEvent, TaskCategory } from '../../main/drivers/types'

interface TasksState {
  tasks: TaskRecord[]
  activeTaskId: string | null
  activeEvents: AgentEvent[]
  loadTasks(): Promise<void>
  openTask(id: string): void
  submitNewTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): Promise<void>
  sendFollowUp(message: string): Promise<void>
}

// Terminal events carry a status change that must also land on the matching entry in `tasks`
// (not just `activeEvents`) — otherwise TaskConversationView's `running` check (derived from
// `task.status === 'running'`) never flips, since the renderer's `tasks` array is a snapshot
// from creation time with no other path back to the main process's TaskStore. Missing this
// left every task stuck showing "思考中..." forever after actually completing (caught by the
// Task 22 e2e test — no unit test exercises a live status transition end-to-end).
function statusForEvent(event: AgentEvent): TaskRecord['status'] | null {
  if (event.type === 'task:completed') return 'completed'
  if (event.type === 'task:failed') return 'failed'
  if (event.type === 'task:needs_input') return 'needs_input'
  return null
}

function applyEvent(state: TasksState, taskId: string, event: AgentEvent): Partial<TasksState> {
  const status = statusForEvent(event)
  return {
    activeEvents: [...state.activeEvents, event],
    tasks: status ? state.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) : state.tasks
  }
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  activeTaskId: null,
  activeEvents: [],

  async loadTasks() {
    const tasks = await window.agentBridge.listTasks()
    set({ tasks })
  },

  openTask(id: string) {
    const record = get().tasks.find((t) => t.id === id)
    set({ activeTaskId: id, activeEvents: record?.events ?? [] })
    window.agentBridge.onEvent(id, (event) => {
      set((state) => applyEvent(state, id, event))
    })
  },

  async submitNewTask(input) {
    const record = await window.agentBridge.createTask(input)
    // Seed from record.events, not []: AgentRuntime emits task:planned synchronously inside
    // startTask(), before this createTask() invoke even resolves, so it's already present on
    // the returned record by the time we get here — discarding it here would silently drop
    // every task's first event (see Task 7's subscribe() replay fix for the mirror-image bug).
    set((state) => ({ tasks: [record, ...state.tasks], activeTaskId: record.id, activeEvents: record.events }))
    window.agentBridge.onEvent(record.id, (event) => {
      set((state) => applyEvent(state, record.id, event))
    })
  },

  async sendFollowUp(message: string) {
    const taskId = get().activeTaskId
    if (!taskId) return
    await window.agentBridge.sendFollowUp(taskId, message)
  }
}))
