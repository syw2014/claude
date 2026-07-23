import fs from 'node:fs'
import path from 'node:path'
import type { AgentDriver, AgentEvent, Task, TaskCategory } from './types'
import { ensureSandboxDir } from '../sandbox'

interface FixtureStep {
  id: string
  title: string
  thinking?: string
  toolCall?: { tool: string; label: string; args: Record<string, unknown> }
  delayMs: number
}

interface Fixture {
  category: TaskCategory
  steps: FixtureStep[]
  writeFile?: { relativePath: string; content: string }
  finalMarkdown: string
  followUp: { thinking?: string; finalMarkdown: string }
}

export class ScriptedDriver implements AgentDriver {
  private timers = new Map<string, NodeJS.Timeout[]>()

  constructor(private fixturesDir: string, private sandboxRoot: string) {}

  private loadFixture(category: TaskCategory): Fixture {
    const file = path.join(this.fixturesDir, `${category}.json`)
    return JSON.parse(fs.readFileSync(file, 'utf-8'))
  }

  start(task: Task, onEvent: (event: AgentEvent) => void): void {
    const fixture = this.loadFixture(task.category)
    const sandboxDir = ensureSandboxDir(this.sandboxRoot, task.id)
    const timers: NodeJS.Timeout[] = []
    let elapsed = 0

    onEvent({ type: 'task:planned', taskId: task.id, steps: fixture.steps.map((s) => ({ id: s.id, title: s.title })) })

    for (const step of fixture.steps) {
      elapsed += step.delayMs
      timers.push(
        setTimeout(() => {
          onEvent({ type: 'step:started', taskId: task.id, stepId: step.id })
          if (step.thinking) onEvent({ type: 'step:thinking', taskId: task.id, stepId: step.id, text: step.thinking })
          if (step.toolCall) {
            onEvent({
              type: 'step:tool_call',
              taskId: task.id,
              stepId: step.id,
              tool: step.toolCall.tool,
              label: step.toolCall.label,
              args: step.toolCall.args
            })
          }
          onEvent({ type: 'step:completed', taskId: task.id, stepId: step.id })
        }, elapsed)
      )
    }

    if (fixture.writeFile) {
      elapsed += 200
      timers.push(
        setTimeout(() => {
          const target = path.join(sandboxDir, fixture.writeFile!.relativePath)
          fs.mkdirSync(path.dirname(target), { recursive: true })
          fs.writeFileSync(target, fixture.writeFile!.content)
          onEvent({ type: 'file:changed', taskId: task.id, path: fixture.writeFile!.relativePath, changeType: 'created' })
        }, elapsed)
      )
    }

    elapsed += 200
    timers.push(
      setTimeout(() => {
        onEvent({ type: 'message:markdown', taskId: task.id, text: fixture.finalMarkdown })
        onEvent({ type: 'task:completed', taskId: task.id })
      }, elapsed)
    )

    this.timers.set(task.id, timers)
  }

  stop(taskId: string): void {
    for (const timer of this.timers.get(taskId) ?? []) clearTimeout(timer)
    this.timers.delete(taskId)
  }
}
