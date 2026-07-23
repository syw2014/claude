import type { TaskRecord } from '../main/taskStore'
import type { AgentEvent, TaskCategory } from '../main/drivers/types'

export interface AgentBridge {
  listTasks(): Promise<TaskRecord[]>
  createTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): Promise<TaskRecord>
  sendFollowUp(taskId: string, message: string): Promise<void>
  onEvent(taskId: string, cb: (event: AgentEvent) => void): () => void
  pickLocalFolder(): Promise<string | null>
}

declare global {
  interface Window {
    agentBridge: AgentBridge
  }
}
