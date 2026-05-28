/*
|--------------------------------------------------------------------------
| Render entrypoint
|--------------------------------------------------------------------------
|
| Render free plans do not provide an interactive shell for one-off database
| setup. This entrypoint can run migrations and seeders before starting the
| HTTP server when enabled via environment variables.
|
*/

import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const APP_ROOT = new URL('../', import.meta.url)
const ACE_ENTRYPOINT = new URL('./ace.js', APP_ROOT)
const APP_ROOT_PATH = fileURLToPath(APP_ROOT)
const ACE_ENTRYPOINT_PATH = fileURLToPath(ACE_ENTRYPOINT)

function isEnabled(value?: string) {
  return value === 'true' || value === '1'
}

function runAceCommand(args: string[], extraEnv: NodeJS.ProcessEnv = {}) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [ACE_ENTRYPOINT_PATH, ...args], {
      cwd: APP_ROOT_PATH,
      env: {
        ...process.env,
        ...extraEnv,
      },
      stdio: 'inherit',
    })

    child.once('error', reject)
    child.once('exit', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`Command "node ace ${args.join(' ')}" exited with code ${code}`))
    })
  })
}

async function setupDatabase() {
  if (!isEnabled(process.env.RUN_DB_SETUP_ON_START)) {
    return
  }

  console.log('[render_start] Running database migrations...')
  await runAceCommand(['migration:run', '--force'])

  if (isEnabled(process.env.RUN_DB_SEED_ON_START)) {
    console.log('[render_start] Running database seeders...')
    await runAceCommand(['db:seed'], {
      DISABLE_USER_EMAILS: process.env.DISABLE_USER_EMAILS || 'true',
    })
  }
}

setupDatabase()
  .then(async () => {
    console.log('[render_start] Starting HTTP server...')
    await import('./server.js')
  })
  .catch((error) => {
    console.error('[render_start] Startup failed')
    console.error(error)
    process.exitCode = 1
  })
