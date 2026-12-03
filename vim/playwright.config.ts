import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './test', testMatch: '*.spec.ts', workers: 1,
  use: { baseURL: 'http://127.0.0.1:5186', channel: process.env.VIM_BROWSER_CHANNEL },
  webServer: { command: 'vite --host 127.0.0.1 --port 5186 --strictPort', url: 'http://127.0.0.1:5186', reuseExistingServer: false }
})
