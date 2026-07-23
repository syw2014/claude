import { contextBridge, ipcRenderer } from 'electron'
import { AgentEventSchema } from '../main/drivers/types'

contextBridge.exposeInMainWorld('agentBridge', {
  listTasks: () => ipcRenderer.invoke('tasks:list'),
  createTask: (input: unknown) => ipcRenderer.invoke('tasks:create', input),
  sendFollowUp: (taskId: string, message: string) => ipcRenderer.invoke('tasks:followUp', taskId, message),
  onEvent: (taskId: string, cb: (event: unknown) => void) => {
    const channel = `event:${taskId}`
    // Schema-validated at the IPC boundary per the design spec's error-handling section — this
    // is the seam a future real CliDriver's output would also cross, so malformed events (from
    // any driver, not just today's ScriptedDriver) get logged and dropped here rather than
    // reaching the renderer's reducers with an unexpected shape. Previously wired nowhere,
    // despite AgentEventSchema being defined and unit-tested since Task 2 (final whole-branch
    // review finding).
    const listener = (_e: unknown, event: unknown) => {
      const result = AgentEventSchema.safeParse(event)
      if (!result.success) {
        console.error('Dropping malformed agent event', result.error, event)
        return
      }
      cb(result.data)
    }
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  pickLocalFolder: () => ipcRenderer.invoke('workspace:pickFolder')
})
