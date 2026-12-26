import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vitest/config'

// Integration tests: run services against the LOCAL Supabase stack
// (`supabase start`). Only .env.development.local is read; .env.local (the
// hosted project) is never loaded. tests/integration/setup.ts also refuses to
// run against any database that is not on this machine.
const envFile = fileURLToPath(new URL('./.env.development.local', import.meta.url))
const localEnv = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      'server-only': fileURLToPath(new URL('./tests/stubs/server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.int.test.ts'],
    setupFiles: ['tests/integration/setup.ts'],
    env: localEnv as Record<string, string>,
    fileParallelism: false,
    testTimeout: 30_000,
  },
})
