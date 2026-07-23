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
// from creation time with no other path back to the main process's TaskStore. Found by Task
// 22's e2e test: without this, every task got stuck showing "思考中..." forever after actually
// completing — no unit test exercises a live status transition end-to-end.
function statusForEvent(event: AgentEvent): TaskRecord['status'] | null {
  if (event.type === 'task:completed') return 'completed'
  if (event.type === 'task:failed') return 'failed'
  if (event.type === 'task:needs_input') return 'needs_input'
  return null
}

// Every event — not just terminal ones — must also be appended to the matching `tasks[]`
// entry's `events` array, not just `activeEvents`. Found by the final whole-branch review:
// without this, reopening a task in the SAME session (openTask reads `record.events`, i.e.
// this array) showed only the task:planned event the record was created with — the entire
// conversation the user just watched stream in was silently lost on reopen. Cross-restart
// reopen happened to work (loadTasks() re-fetches full events from the JSON store on mount),
// which is why this went uncaught until someone reopened a task without restarting the app.
function applyEvent(state: TasksState, taskId: string, event: AgentEvent): Partial<TasksState> {
  const status = statusForEvent(event)
  return {
    activeEvents: [...state.activeEvents, event],
    tasks: state.tasks.map((t) =>
      t.id === taskId ? { ...t, events: [...t.events, event], status: status ?? t.status } : t
    )
  }
}

// Tracks the live subscription so switching tasks unsubscribes the previous one instead of
// stacking listeners indefinitely (each openTask/submitNewTask call used to add a new one
// without ever removing the last).
let unsubscribeFromActiveTask: (() => void) | null = null

function subscribeTo(taskId: string, set: (fn: (state: TasksState) => Partial<TasksState>) => void): void {
  unsubscribeFromActiveTask?.()
  unsubscribeFromActiveTask = window.agentBridge.onEvent(taskId, (event) => {
    set((state) => applyEvent(state, taskId, event))
  })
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
    subscribeTo(id, set)
  },

  async submitNewTask(input) {
    const record = await window.agentBridge.createTask(input)
    // Seed from record.events, not []: AgentRuntime emits task:planned synchronously inside
    // startTask(), before this createTask() invoke even resolves, so it's already present on
    // the returned record by the time we get here — discarding it here would silently drop
    // every task's first event (see Task 7's subscribe() replay fix for the mirror-image bug).
    set((state) => ({ tasks: [record, ...state.tasks], activeTaskId: record.id, activeEvents: record.events }))
    subscribeTo(record.id, set)
  },

  async sendFollowUp(message: string) {
    const taskId = get().activeTaskId
    if (!taskId) return
    await window.agentBridge.sendFollowUp(taskId, message)
  }
}))
