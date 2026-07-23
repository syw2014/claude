import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'node:path'
import { TaskStore } from './taskStore'
import { AgentRuntime } from './agentRuntime'
import { registerIpcHandlers } from './ipc'

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 808,
    // Traffic lights float over the renderer's own .app-topbar row (matching the real app's
    // custom title bar with sidebar-toggle/search/filter icons) instead of a native title bar.
    titleBarStyle: 'hiddenInset',
    webPreferences: { preload: path.join(__dirname, '../preload/index.js') }
  })

  const userData = app.getPath('userData')
  const store = new TaskStore(path.join(userData, 'tasks.json'))
  const runtime = new AgentRuntime(store, path.join(userData, 'workspace'), path.join(__dirname, 'drivers/fixtures'))
  registerIpcHandlers(ipcMain, runtime, store, dialog, win.webContents)

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
