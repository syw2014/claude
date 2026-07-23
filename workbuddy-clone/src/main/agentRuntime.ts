import fs from 'node:fs'
import path from 'node:path'
import type { TaskStore } from './taskStore'
import type { AgentEvent, TaskCategory } from './drivers/types'
import { ScriptedDriver } from './drivers/scriptedDriver'

type Listener = (event: AgentEvent) => void

export class AgentRuntime {
  private driver: ScriptedDriver
  private listeners = new Map<string, Set<Listener>>()

  constructor(private store: TaskStore, private sandboxRoot: string, private fixturesDir: string) {
    this.driver = new ScriptedDriver(fixturesDir, sandboxRoot)
  }

  private emit(taskId: string, event: AgentEvent): void {
    this.store.appendEvent(taskId, event)
    if (event.type === 'task:completed' || event.type === 'task:failed') {
      this.store.updateStatus(taskId, event.type === 'task:completed' ? 'completed' : 'failed')
    }
    if (event.type === 'task:needs_input') this.store.updateStatus(taskId, 'needs_input')
    for (const listener of this.listeners.get(taskId) ?? []) listener(event)
  }

  startTask(input: {
    title: string
    category: TaskCategory
    workspacePath: string
    permissionMode: 'sandboxed' | 'full_access'
    modelChoice: string
  }) {
    const record = this.store.create(input)
    this.driver.start(record, (event) => this.emit(record.id, event))
    return record
  }

  sendFollowUp(taskId: string, message: string): void {
    const record = this.store.get(taskId)
    if (!record) throw new Error(`Unknown task: ${taskId}`)
    const fixture = JSON.parse(
      fs.readFileSync(path.join(this.fixturesDir, `${record.category}.json`), 'utf-8')
    )
    const stepId = `followup-${record.events.length}`
    setTimeout(() => {
      if (fixture.followUp.thinking) {
        this.emit(taskId, { type: 'step:thinking', taskId, stepId, text: fixture.followUp.thinking })
      }
      this.emit(taskId, { type: 'message:markdown', taskId, text: fixture.followUp.finalMarkdown })
    }, 300)
  }

  subscribe(taskId: string, cb: Listener): () => void {
    if (!this.listeners.has(taskId)) this.listeners.set(taskId, new Set())
    this.listeners.get(taskId)!.add(cb)
    // Replay historical events
    const record = this.store.get(taskId)
    if (record) {
      for (const event of record.events) {
        cb(event)
      }
    }
    return () => this.listeners.get(taskId)?.delete(cb)
  }
}
