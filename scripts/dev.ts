import { execSync, spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '..')
const processes: ChildProcess[] = []

function cleanup() {
  console.log('\n[dev] Shutting down all processes...')
  for (const proc of processes) {
    if (proc.pid) {
      try {
        process.kill(-proc.pid, 'SIGTERM')
      } catch {
        proc.kill('SIGTERM')
      }
    }
  }
  process.exit(0)
}

process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)

function startProcess(
  name: string,
  command: string,
  args: string[],
  cwd: string,
  color: string
): ChildProcess {
  console.log(`[dev] Starting ${name}...`)

  const proc = spawn(command, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
    detached: true,
  })

  proc.stdout?.on('data', (data: Buffer) => {
    const lines = data.toString().trim().split('\n')
    for (const line of lines) {
      console.log(`${color}[${name}]${'\x1b[0m'} ${line}`)
    }
  })

  proc.stderr?.on('data', (data: Buffer) => {
    const lines = data.toString().trim().split('\n')
    for (const line of lines) {
      console.error(`${color}[${name}]${'\x1b[0m'} ${line}`)
    }
  })

  proc.on('exit', (code) => {
    console.log(`[dev] ${name} exited with code ${code}`)
  })

  processes.push(proc)
  return proc
}

async function waitForService(url: string, name: string, maxRetries = 60) {
  console.log(`[dev] Waiting for ${name} at ${url}...`)
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url)
      if (response.ok) {
        console.log(`[dev] ${name} is ready!`)
        return
      }
    } catch {
      // Not ready yet
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`${name} failed to start within ${maxRetries} seconds`)
}

async function main() {
  console.log('[dev] Starting Note Researcher Cowork in development mode...\n')

  // 1. Start Python backend
  startProcess(
    'backend',
    'python3',
    ['-m', 'uv', 'run', 'uvicorn', 'src.note_researcher.main:app', '--reload', '--port', '8420'],
    path.join(ROOT, 'backend'),
    '\x1b[34m' // Blue
  )

  // 2. Start Next.js frontend
  startProcess(
    'frontend',
    'npx',
    ['next', 'dev', '--port', '3000'],
    path.join(ROOT, 'frontend'),
    '\x1b[32m' // Green
  )

  // 3. Wait for both services
  await Promise.all([
    waitForService('http://localhost:8420/api/v1/health', 'Backend'),
    waitForService('http://localhost:3000', 'Frontend'),
  ])

  console.log('\n[dev] All services ready!')

  // 4. Start Electron
  startProcess(
    'electron',
    'npx',
    ['tsup', 'src/main.ts', 'src/preload.ts', '--outDir', 'dist', '--format', 'cjs', '--no-watch'],
    path.join(ROOT, 'electron'),
    '\x1b[33m' // Yellow
  )

  // Wait a moment for tsup to finish, then start electron
  await new Promise((r) => setTimeout(r, 3000))

  startProcess(
    'electron-app',
    'npx',
    ['electron', '.'],
    path.join(ROOT, 'electron'),
    '\x1b[35m' // Magenta
  )

  console.log('\n[dev] Electron app launched! Press Ctrl+C to stop all processes.\n')
}

main().catch((err) => {
  console.error('[dev] Fatal error:', err)
  cleanup()
})
