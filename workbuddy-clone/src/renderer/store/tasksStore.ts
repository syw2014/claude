import { create } from 'zustand'
import type { TaskRecord } from '../../main/taskStore'
import type { AgentEvent, TaskCategory } from '../../main/drivers/types'

// A user message isn't part of the AgentEvent protocol (there's no "user:message" event type,
// and follow-up text is never persisted to TaskStore — only the initial task.title is), so it's
// tracked here as a renderer-only marker: the text plus how many activeEvents existed when it
// was sent, which is what lets TaskConversationView interleave it at the right point in the
// timeline. Found missing entirely by the final whole-branch review: UserMessage was built and
// unit-tested in Task 18 but never actually rendered anywhere in the running app.
export interface UserMessageEntry {
  text: string
  beforeIndex: number
}

interface TasksState {
  tasks: TaskRecord[]
  activeTaskId: string | null
  activeEvents: AgentEvent[]
  activeUserMessages: UserMessageEntry[]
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
  activeUserMessages: [],

  async loadTasks() {
    const tasks = await window.agentBridge.listTasks()
    set({ tasks })
  },

  openTask(id: string) {
    const record = get().tasks.find((t) => t.id === id)
    // Reconstructs the initial user message from task.title, which is always persisted — but a
    // follow-up sent in a PAST session is not recoverable here, since its text was never stored
    // anywhere (AgentRuntime.sendFollowUp only persists the driver's scripted reply events, not
    // the follow-up text itself). Known, documented limitation: cross-session reopen shows the
    // opening message but not past follow-up prompts; same-session reopen shows everything.
    set({
      activeTaskId: id,
      activeEvents: record?.events ?? [],
      activeUserMessages: record ? [{ text: record.title, beforeIndex: 0 }] : []
    })
    subscribeTo(id, set)
  },

  async submitNewTask(input) {
    const record = await window.agentBridge.createTask(input)
    // Seed from record.events, not []: AgentRuntime emits task:planned synchronously inside
    // startTask(), before this createTask() invoke even resolves, so it's already present on
    // the returned record by the time we get here — discarding it here would silently drop
    // every task's first event (see Task 7's subscribe() replay fix for the mirror-image bug).
    set((state) => ({
      tasks: [record, ...state.tasks],
      activeTaskId: record.id,
      activeEvents: record.events,
      activeUserMessages: [{ text: input.title, beforeIndex: 0 }]
    }))
    subscribeTo(record.id, set)
  },

  async sendFollowUp(message: string) {
    const taskId = get().activeTaskId
    if (!taskId) return
    set((state) => ({
      activeUserMessages: [...state.activeUserMessages, { text: message, beforeIndex: state.activeEvents.length }]
    }))
    await window.agentBridge.sendFollowUp(taskId, message)
  }
}))
