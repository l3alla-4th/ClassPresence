import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(__dirname, '..')
const isWindows = process.platform === 'win32'
const defaultPython = process.env.PYTHON || (isWindows ? 'python' : 'python3')
const venvDir = path.join(workspaceRoot, '.venv')
const venvPython = path.join(venvDir, isWindows ? 'Scripts' : 'bin', isWindows ? 'python.exe' : 'python')

const runCommand = (command, args, options = {}) => {
  const useShell = options.shell ?? (isWindows && !path.isAbsolute(command))
  return spawnSync(command, args, { ...options, shell: useShell })
}

const ensureVirtualEnv = () => {
  if (existsSync(venvPython)) {
    console.log('⚙️  Existing .venv detected. Skipping creation step.')
    return true
  }

  console.log('⚙️  Creating Python virtual environment at .venv ...')
  const createResult = runCommand(defaultPython, ['-m', 'venv', '.venv'], {
    cwd: workspaceRoot,
    stdio: 'inherit',
  })

  if (createResult.status !== 0) {
    console.warn('⚠️  Unable to create .venv. Falling back to global interpreter for backend dependencies.')
    return false
  }

  return true
}

const commands = [
  {
    title: 'Installing npm workspaces',
    run: () => runCommand('npm', ['install'], { cwd: workspaceRoot, stdio: 'inherit' }),
  },
  {
    title: 'Installing Python backend dependencies',
    run: () => {
      const requirements = path.join(workspaceRoot, 'backend', 'requirements.txt')
      if (!existsSync(requirements)) {
        console.warn('Skipping backend install: requirements.txt missing')
        return { status: 0 }
      }

      const venvAvailable = ensureVirtualEnv()
      const pythonExec = venvAvailable && existsSync(venvPython) ? venvPython : defaultPython

      return runCommand(pythonExec, ['-m', 'pip', 'install', '-r', requirements], {
        cwd: workspaceRoot,
        stdio: 'inherit',
      })
    },
  },
]

for (const command of commands) {
  console.log(`\n➡️  ${command.title}`)
  const result = command.run()
  if (result.status !== 0) {
    console.error(`❌ ${command.title} failed`)
    process.exit(result.status ?? 1)
  }
}

console.log('\n✅ Workspace ready. Use "npm run dev" to start web + backend.')
