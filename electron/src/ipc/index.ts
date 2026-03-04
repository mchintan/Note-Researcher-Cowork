import { ipcMain } from 'electron'
import { registerFileHandlers } from './file-handlers'
import { registerAppHandlers } from './app-handlers'

export function registerIpcHandlers() {
  registerFileHandlers(ipcMain)
  registerAppHandlers(ipcMain)
}
