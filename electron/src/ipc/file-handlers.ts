import { dialog, BrowserWindow, type IpcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'

export function registerFileHandlers(ipcMain: IpcMain) {
  ipcMain.handle('dialog:openFile', async () => {
    const window = BrowserWindow.getFocusedWindow()
    if (!window) return null

    const result = await dialog.showOpenDialog(window, {
      properties: ['openFile'],
      filters: [
        { name: 'Documents', extensions: ['pdf', 'txt', 'md', 'docx', 'csv'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    })

    if (result.canceled || result.filePaths.length === 0) return null

    const filePath = result.filePaths[0]
    const content = await readFile(filePath, 'utf-8')
    return { path: filePath, content }
  })

  ipcMain.handle(
    'dialog:saveFile',
    async (_event, data: string, defaultName: string) => {
      const window = BrowserWindow.getFocusedWindow()
      if (!window) return null

      const result = await dialog.showSaveDialog(window, {
        defaultPath: defaultName,
        filters: [
          { name: 'All Files', extensions: ['*'] },
        ],
      })

      if (result.canceled || !result.filePath) return null

      await writeFile(result.filePath, data, 'utf-8')
      return result.filePath
    }
  )
}
