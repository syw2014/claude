import { z } from 'zod'

export type TaskCategory = 'daily-office' | 'code-dev' | 'design-creative'

export interface Task {
  id: string
  title: string
  category: TaskCategory
  createdAt: string
  status: 'running' | 'completed' | 'failed' | 'needs_input'
  workspacePath: string
  permissionMode: 'sandboxed' | 'full_access'
  modelChoice: string
}

const base = { taskId: z.string() }

export const AgentEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('task:planned'), ...base, steps: z.array(z.object({ id: z.string(), title: z.string() })) }),
  z.object({ type: z.literal('step:started'), ...base, stepId: z.string() }),
  z.object({ type: z.literal('step:thinking'), ...base, stepId: z.string(), text: z.string() }),
  z.object({
    type: z.literal('step:tool_call'),
    ...base,
    stepId: z.string(),
    tool: z.string(),
    label: z.string(),
    args: z.record(z.unknown())
  }),
  z.object({ type: z.literal('message:markdown'), ...base, text: z.string() }),
  z.object({
    type: z.literal('file:changed'),
    ...base,
    path: z.string(),
    changeType: z.enum(['created', 'modified', 'deleted']),
    diff: z.string().optional()
  }),
  z.object({ type: z.literal('step:completed'), ...base, stepId: z.string() }),
  z.object({ type: z.literal('step:failed'), ...base, stepId: z.string(), error: z.string() }),
  z.object({ type: z.literal('task:completed'), ...base }),
  z.object({ type: z.literal('task:failed'), ...base, error: z.string() }),
  z.object({ type: z.literal('task:needs_input'), ...base, question: z.string() })
])

export type AgentEvent = z.infer<typeof AgentEventSchema>

export interface AgentDriver {
  start(task: Task, onEvent: (event: AgentEvent) => void): void
  stop(taskId: string): void
}
