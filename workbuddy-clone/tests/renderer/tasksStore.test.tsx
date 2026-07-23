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
    // createTask returns a task:planned event already on record.events, mirroring the real
    // IPC round-trip: AgentRuntime.startTask() emits it synchronously, before this call even
    // resolves. Asserting it's present before capturedCb ever fires is what actually
    // distinguishes "seeded from record.events" from the regression this test guards against
    // ("seeded from []") — the previous version of this test used events: [] in the mock,
    // so it passed identically whichever way submitNewTask was implemented.
    const seedEvent = { type: 'task:planned', taskId: 'new-1', steps: [] }
    let capturedCb: ((e: unknown) => void) | undefined
    window.agentBridge = {
      listTasks: vi.fn(async () => []),
      createTask: vi.fn(async (input) => ({ id: 'new-1', ...input, events: [seedEvent] })),
      sendFollowUp: vi.fn(),
      onEvent: vi.fn((_taskId, cb) => { capturedCb = cb; return () => {} }),
      pickLocalFolder: vi.fn()
    } as any

    await useTasksStore.getState().submitNewTask({
      title: 't', category: 'daily-office', workspacePath: '/tmp', permissionMode: 'sandboxed', modelChoice: 'Auto'
    })

    expect(useTasksStore.getState().activeTaskId).toBe('new-1')
    expect(useTasksStore.getState().activeEvents).toEqual([seedEvent])

    capturedCb?.({ type: 'message:markdown', taskId: 'new-1', text: 'hi' })
    expect(useTasksStore.getState().activeEvents).toEqual([
      seedEvent,
      { type: 'message:markdown', taskId: 'new-1', text: 'hi' }
    ])
  })
})
