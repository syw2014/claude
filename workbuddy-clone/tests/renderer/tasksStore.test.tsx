import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useTasksStore } from '../../src/renderer/store/tasksStore'

beforeEach(() => {
  useTasksStore.setState({ tasks: [], activeTaskId: null, activeEvents: [] })
  ;(globalThis as any).window = { agentBridge: undefined }
})

describe('useTasksStore', () => {
  it('loadTasks populates tasks from agentBridge', async () => {
    window.agentBridge = {
      listTasks: vi.fn(async () => [{ id: 't1', title: 'x' }]),
      createTask: vi.fn(),
      sendFollowUp: vi.fn(),
      onEvent: vi.fn(() => () => {}),
      pickLocalFolder: vi.fn()
    } as any

    await useTasksStore.getState().loadTasks()
    expect(useTasksStore.getState().tasks).toEqual([{ id: 't1', title: 'x' }])
  })

  it('submitNewTask creates a task, sets it active, and subscribes to its events', async () => {
    let capturedCb: ((e: unknown) => void) | undefined
    window.agentBridge = {
      listTasks: vi.fn(async () => []),
      createTask: vi.fn(async (input) => ({ id: 'new-1', ...input, events: [] })),
      sendFollowUp: vi.fn(),
      onEvent: vi.fn((_taskId, cb) => { capturedCb = cb; return () => {} }),
      pickLocalFolder: vi.fn()
    } as any

    await useTasksStore.getState().submitNewTask({
      title: 't', category: 'daily-office', workspacePath: '/tmp', permissionMode: 'sandboxed', modelChoice: 'Auto'
    })

    expect(useTasksStore.getState().activeTaskId).toBe('new-1')
    capturedCb?.({ type: 'message:markdown', taskId: 'new-1', text: 'hi' })
    expect(useTasksStore.getState().activeEvents).toEqual([{ type: 'message:markdown', taskId: 'new-1', text: 'hi' }])
  })
})
