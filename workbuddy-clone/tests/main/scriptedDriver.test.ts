import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ScriptedDriver } from '../../src/main/drivers/scriptedDriver'
import type { Task, AgentEvent } from '../../src/main/drivers/types'

let sandboxRoot: string
const fixturesDir = path.join(__dirname, '../../src/main/drivers/fixtures')

beforeEach(() => {
  vi.useFakeTimers()
  sandboxRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-driver-'))
})

afterEach(() => {
  vi.useRealTimers()
  fs.rmSync(sandboxRoot, { recursive: true, force: true })
})

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1', title: 'demo', category: 'daily-office', createdAt: new Date().toISOString(),
    status: 'running', workspacePath: '/tmp/ws', permissionMode: 'sandboxed', modelChoice: 'Auto',
    ...overrides
  }
}

describe('ScriptedDriver', () => {
  it('emits task:planned, per-step events, writes the demo file, then task:completed', async () => {
    const driver = new ScriptedDriver(fixturesDir, sandboxRoot)
    const events: AgentEvent[] = []
    driver.start(makeTask(), (e) => events.push(e))

    await vi.runAllTimersAsync()

    expect(events[0]).toMatchObject({ type: 'task:planned' })
    expect(events.some((e) => e.type === 'step:thinking')).toBe(true)
    expect(events.some((e) => e.type === 'step:tool_call' && e.tool === 'search_knowledge')).toBe(true)
    expect(events.some((e) => e.type === 'file:changed' && e.changeType === 'created')).toBe(true)
    expect(events.some((e) => e.type === 'message:markdown')).toBe(true)
    expect(events.at(-1)).toMatchObject({ type: 'task:completed' })

    const written = fs.readFileSync(path.join(sandboxRoot, 't1', 'output/summary.md'), 'utf-8')
    expect(written).toContain('任务总结')
  })

  it.each(['daily-office', 'code-dev', 'design-creative'] as const)(
    'resolves the %s fixture and completes without throwing',
    async (category) => {
      const driver = new ScriptedDriver(fixturesDir, sandboxRoot)
      const events: AgentEvent[] = []
      driver.start(makeTask({ id: `t-${category}`, category }), (e) => events.push(e))
      await vi.runAllTimersAsync()
      expect(events.at(-1)).toMatchObject({ type: 'task:completed' })
    }
  )
})
