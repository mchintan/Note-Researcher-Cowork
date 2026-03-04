import { spawn, ChildProcess } from 'node:child_process'
import path from 'node:path'
import { app } from 'electron'
import treeKill from 'tree-kill'

const BACKEND_PORT = 8420

export class BackendManager {
  private process: ChildProcess | null = null
  private _backendPort: number = BACKEND_PORT
  private _frontendPort: number = 3000

  get backendPort() {
    return this._backendPort
  }

  get frontendPort() {
    return this._frontendPort
  }

  async start(): Promise<void> {
    const isDev = !app.isPackaged

    if (isDev) {
      // In dev, backend is started separately via npm run dev:backend
      console.log('[backend-manager] Dev mode: waiting for external backend...')
      await this.waitForBackend()
      console.log('[backend-manager] Backend is ready')
      return
    }

    // In production, spawn the PyInstaller-bundled executable
    const backendPath = path.join(
      process.resourcesPath,
      'backend',
      'note-researcher'
    )

    console.log(`[backend-manager] Starting backend: ${backendPath}`)
    this.process = spawn(backendPath, ['--port', String(this._backendPort)], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    this.process.stdout?.on('data', (data: Buffer) => {
      console.log(`[backend] ${data.toString().trim()}`)
    })

    this.process.stderr?.on('data', (data: Buffer) => {
      console.error(`[backend] ${data.toString().trim()}`)
    })

    this.process.on('exit', (code) => {
      console.log(`[backend-manager] Backend exited with code ${code}`)
      this.process = null
    })

    await this.waitForBackend()
    console.log('[backend-manager] Backend is ready')
  }

  private async waitForBackend(maxRetries = 30): Promise<void> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await fetch(
          `http://localhost:${this._backendPort}/api/v1/health`
        )
        if (response.ok) return
      } catch {
        // Backend not ready yet
      }
      await new Promise((r) => setTimeout(r, 1000))
    }
    throw new Error('Backend failed to start within 30 seconds')
  }

  async stop(): Promise<void> {
    if (this.process && this.process.pid) {
      console.log('[backend-manager] Stopping backend...')
      return new Promise<void>((resolve) => {
        treeKill(this.process!.pid!, 'SIGTERM', (err) => {
          if (err) {
            console.error('[backend-manager] Error stopping backend:', err)
          }
          this.process = null
          resolve()
        })
      })
    }
  }
}
