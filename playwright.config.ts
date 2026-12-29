import { defineConfig } from '@playwright/test'

const command = 'node packages/nuxt/playground/.output/server/index.mjs'
const port = 3456
const portWithoutPresets = 3457
const portDevelopment = 3458

export default defineConfig({
  projects: [
    {
      name: 'presets',
      testIgnore: /(development|without-presets)\.spec/,
      use: { baseURL: `http://localhost:${port}` },
    },
    {
      name: 'without-presets',
      testMatch: /without-presets/,
      use: { baseURL: `http://localhost:${portWithoutPresets}` },
    },
    {
      name: 'development',
      testMatch: /development\.spec/,
      use: { baseURL: `http://localhost:${portDevelopment}` },
    },
  ],
  testDir: 'packages',
  // integrations detect automation in headless mode, and the runner's preinstalled Chrome skips a download
  use: { channel: 'chrome' },
  webServer: [
    {
      command,
      env: {
        NUXT_PUBLIC_I18N_BASE_URL: `http://localhost:${port}`,
        PORT: String(port),
      },
      port,
    },
    {
      command,
      env: { NUXT_CSP_PRESETS_PRESETS: '[]', PORT: String(portWithoutPresets) },
      port: portWithoutPresets,
    },
    {
      command: `pnpm --filter @dargmuesli/nuxt-csp-presets exec nuxt dev playground-development --port ${portDevelopment}`,
      port: portDevelopment,
    },
  ],
})
