import type { AgentRuntime } from './agentRuntime'
import type { TaskStore } from './taskStore'
import type { AgentEvent } from './drivers/types'

interface IpcMainLike {
  handle(channel: string, fn: (event: unknown, ...args: any[]) => any): void
}
interface DialogLike {
  // properties is optional (not string[]) to match Electron's real OpenDialogOptions —
  // a required field here fails typecheck when the real `dialog` is passed in, even
  // though every call site in this codebase always sets it.
  showOpenDialog(opts: { properties?: string[] }): Promise<{ canceled: boolean; filePaths: string[] }>
}
interface SenderLike {
  send(channel: string, ...args: unknown[]): void
}

export function registerIpcHandlers(
  ipcMain: IpcMainLike,
  runtime: AgentRuntime,
  store: TaskStore,
  dialog: DialogLike,
  sender: SenderLike
): void {
  ipcMain.handle('tasks:list', () => store.list())

  ipcMain.handle('tasks:create', (_e, input) => {
    const record = runtime.startTask(input)
    runtime.subscribe(record.id, (event: AgentEvent) => sender.send(`event:${record.id}`, event))
    return record
  })

  ipcMain.handle('tasks:followUp', (_e, taskId: string, message: string) => {
    runtime.sendFollowUp(taskId, message)
  })

  ipcMain.handle('workspace:pickFolder', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
}
