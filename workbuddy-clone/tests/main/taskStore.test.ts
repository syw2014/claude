import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { TaskStore } from '../../src/main/taskStore'

let dir: string
let filePath: string

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buddyclone-'))
  filePath = path.join(dir, 'tasks.json')
})

afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('TaskStore', () => {
  it('starts empty when no file exists', () => {
    const store = new TaskStore(filePath)
    expect(store.list()).toEqual([])
  })

  it('creates a task with defaults and persists it', () => {
    const store = new TaskStore(filePath)
    const record = store.create({
      title: '总结文档',
      category: 'daily-office',
      workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed',
      modelChoice: 'Auto'
    })
    expect(record.status).toBe('running')
    expect(record.events).toEqual([])
    expect(store.get(record.id)).toEqual(record)

    const reloaded = new TaskStore(filePath)
    expect(reloaded.get(record.id)?.title).toBe('总结文档')
  })

  it('appends events and updates status', () => {
    const store = new TaskStore(filePath)
    const record = store.create({
      title: 't', category: 'code-dev', workspacePath: '/tmp/ws',
      permissionMode: 'sandboxed', modelChoice: 'Auto'
    })
    store.appendEvent(record.id, { type: 'task:completed', taskId: record.id })
    store.updateStatus(record.id, 'completed')
    const updated = store.get(record.id)!
    expect(updated.events).toHaveLength(1)
    expect(updated.status).toBe('completed')
  })
})
