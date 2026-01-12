import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(__dirname, '..')
const isWindows = process.platform === 'win32'
const defaultPython = process.env.PYTHON || (isWindows ? 'python' : 'python3')
const venvPython = path.join(workspaceRoot, '.venv', isWindows ? 'Scripts' : 'bin', isWindows ? 'python.exe' : 'python')
const pythonExec = existsSync(venvPython) ? venvPython : defaultPython

console.log(`Starting backend with ${existsSync(venvPython) ? 'virtual env' : 'system'} interpreter: ${pythonExec}`)

const child = spawn(pythonExec, ['backend/facial_recognition_api.py'], {
  cwd: workspaceRoot,
  stdio: 'inherit',
  shell: false,
})

child.on('exit', (code) => {
  process.exit(code ?? 0)
})
