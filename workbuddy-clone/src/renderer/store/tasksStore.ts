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
      set((state) => ({ activeEvents: [...state.activeEvents, event] }))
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
      set((state) => ({ activeEvents: [...state.activeEvents, event] }))
    })
  },

  async sendFollowUp(message: string) {
    const taskId = get().activeTaskId
    if (!taskId) return
    await window.agentBridge.sendFollowUp(taskId, message)
  }
}))
