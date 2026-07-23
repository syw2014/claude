import fs from 'node:fs'
import crypto from 'node:crypto'
import type { Task, AgentEvent, TaskCategory } from './drivers/types'

export interface TaskRecord extends Task {
  events: AgentEvent[]
}

export class TaskStore {
  private records: TaskRecord[]

  constructor(private filePath: string) {
    this.records = this.load()
  }

  private load(): TaskRecord[] {
    if (!fs.existsSync(this.filePath)) return []
    return JSON.parse(fs.readFileSync(this.filePath, 'utf-8'))
  }

  private save(): void {
    fs.writeFileSync(this.filePath, JSON.stringify(this.records, null, 2))
  }

  list(): TaskRecord[] {
    return this.records
  }

  get(id: string): TaskRecord | undefined {
    return this.records.find((r) => r.id === id)
  }

  create(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }): TaskRecord {
    const record: TaskRecord = {
      id: crypto.randomUUID(),
      title: input.title,
      category: input.category,
      createdAt: new Date().toISOString(),
      status: 'running',
      workspacePath: input.workspacePath,
      permissionMode: input.permissionMode,
      modelChoice: input.modelChoice,
      events: []
    }
    this.records.push(record)
    this.save()
    return record
  }

  appendEvent(taskId: string, event: AgentEvent): void {
    const record = this.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    record.events.push(event)
    this.save()
  }

  updateStatus(taskId: string, status: Task['status']): void {
    const record = this.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    record.status = status
    this.save()
  }
}
