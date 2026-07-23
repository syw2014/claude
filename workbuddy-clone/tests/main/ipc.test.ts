import { describe, it, expect, vi, beforeEach } from 'vitest'
import { registerIpcHandlers } from '../../src/main/ipc'

function makeFakeIpcMain() {
  const handlers = new Map<string, (...args: any[]) => any>()
  return {
    handle: (channel: string, fn: (...args: any[]) => any) => handlers.set(channel, fn),
    invoke: (channel: string, ...args: any[]) => handlers.get(channel)!(null, ...args)
  }
}

describe('registerIpcHandlers', () => {
  let ipcMain: ReturnType<typeof makeFakeIpcMain>
  let runtime: any
  let store: any
  let dialog: any
  let sender: { send: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    ipcMain = makeFakeIpcMain()
    store = { list: vi.fn(() => [{ id: 't1' }]) }
    runtime = { startTask: vi.fn((input) => ({ id: 't1', ...input })), sendFollowUp: vi.fn(), subscribe: vi.fn(() => () => {}) }
    dialog = { showOpenDialog: vi.fn(async () => ({ canceled: false, filePaths: ['/tmp/chosen'] })) }
    sender = { send: vi.fn() }
    registerIpcHandlers(ipcMain as any, runtime, store, dialog as any, sender)
  })

  it('wires tasks:list to store.list', async () => {
    const result = await ipcMain.invoke('tasks:list')
    expect(result).toEqual([{ id: 't1' }])
  })

  it('wires tasks:create to runtime.startTask and subscribes to forward its events to the sender', async () => {
    const input = { title: 't', category: 'daily-office', workspacePath: '/tmp', permissionMode: 'sandboxed', modelChoice: 'Auto' }
    const result = await ipcMain.invoke('tasks:create', input)
    expect(runtime.startTask).toHaveBeenCalledWith(input)
    expect(result).toMatchObject({ id: 't1' })
    expect(runtime.subscribe).toHaveBeenCalledWith('t1', expect.any(Function))

    const forwardedCb = runtime.subscribe.mock.calls[0][1]
    forwardedCb({ type: 'task:completed', taskId: 't1' })
    expect(sender.send).toHaveBeenCalledWith('event:t1', { type: 'task:completed', taskId: 't1' })
  })

  it('wires tasks:followUp to runtime.sendFollowUp', async () => {
    await ipcMain.invoke('tasks:followUp', 't1', 'hi')
    expect(runtime.sendFollowUp).toHaveBeenCalledWith('t1', 'hi')
  })

  it('wires workspace:pickFolder to dialog.showOpenDialog and returns the chosen path', async () => {
    const result = await ipcMain.invoke('workspace:pickFolder')
    expect(result).toBe('/tmp/chosen')
  })

  it('returns null when the folder dialog is canceled', async () => {
    dialog.showOpenDialog = vi.fn(async () => ({ canceled: true, filePaths: [] }))
    ipcMain = makeFakeIpcMain()
    registerIpcHandlers(ipcMain as any, runtime, store, dialog as any, sender)
    const result = await ipcMain.invoke('workspace:pickFolder')
    expect(result).toBeNull()
  })
})
