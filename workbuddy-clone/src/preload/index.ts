import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('agentBridge', {
  listTasks: () => ipcRenderer.invoke('tasks:list'),
  createTask: (input: unknown) => ipcRenderer.invoke('tasks:create', input),
  sendFollowUp: (taskId: string, message: string) => ipcRenderer.invoke('tasks:followUp', taskId, message),
  onEvent: (taskId: string, cb: (event: unknown) => void) => {
    const channel = `event:${taskId}`
    const listener = (_e: unknown, event: unknown) => cb(event)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  },
  pickLocalFolder: () => ipcRenderer.invoke('workspace:pickFolder')
})
