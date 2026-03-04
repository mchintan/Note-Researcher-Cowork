import { app, BrowserWindow } from 'electron'
import path from 'node:path'
import { BackendManager } from './services/backend-manager'
import { registerIpcHandlers } from './ipc'
import { createMenu } from './menu'

const isDev = !app.isPackaged

let mainWindow: BrowserWindow | null = null
const backendManager = new BackendManager()

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  const frontendURL = isDev
    ? 'http://localhost:3000'
    : `http://localhost:${backendManager.frontendPort}`

  mainWindow.loadURL(frontendURL)

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  // Start Python backend
  await backendManager.start()

  // Register IPC handlers
  registerIpcHandlers()

  // Set up application menu
  createMenu()

  // Create window
  await createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', async () => {
  await backendManager.stop()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', async () => {
  await backendManager.stop()
})
