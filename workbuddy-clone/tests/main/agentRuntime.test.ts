import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { AgentRuntime } from '../../src/main/agentRuntime'
import { TaskStore } from '../../src/main/taskStore'
import type { AgentEvent } from '../../src/main/drivers/types'

let dir: string
const fixturesDir = path.join(__dirname, '../../src/main/drivers/fixtures')

beforeEach(() => {
  vi.useFakeTimers()
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-runtime-'))
})

afterEach(() => {
  vi.useRealTimers()
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('AgentRuntime', () => {
  it('starts a task, streams events to subscribers, and persists them to the store', async () => {
    const store = new TaskStore(path.join(dir, 'tasks.json'))
    const runtime = new AgentRuntime(store, path.join(dir, 'workspace'), fixturesDir)

    const record = runtime.startTask({
      title: '总结文档', category: 'daily-office', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })

    const received: AgentEvent[] = []
    const unsubscribe = runtime.subscribe(record.id, (e) => received.push(e))

    await vi.runAllTimersAsync()
    unsubscribe()

    expect(received.at(-1)).toMatchObject({ type: 'task:completed' })
    expect(store.get(record.id)?.events.length).toBe(received.length)
    expect(store.get(record.id)?.status).toBe('completed')
  })

  it('appends a follow-up message and streams its scripted reply', async () => {
    const store = new TaskStore(path.join(dir, 'tasks.json'))
    const runtime = new AgentRuntime(store, path.join(dir, 'workspace'), fixturesDir)
    const record = runtime.startTask({
      title: 't', category: 'daily-office', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })
    await vi.runAllTimersAsync()

    const received: AgentEvent[] = []
    runtime.subscribe(record.id, (e) => received.push(e))
    runtime.sendFollowUp(record.id, '再补充一点')
    await vi.runAllTimersAsync()

    expect(received.some((e) => e.type === 'message:markdown' && e.text.includes('补充说明'))).toBe(true)
  })
})
