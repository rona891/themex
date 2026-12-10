import { defineConfig, devices } from '@playwright/test';

const PUERTO = 8796;

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.resultados',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PUERTO}` },
  projects: [
    { name: 'humo', testMatch: /humo\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'capturas', testMatch: /capturas\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: "node -e \"require('fs').rmSync('./e2e/.datos',{recursive:true,force:true})\" && npx tsx src/servidor/index.ts",
    url: `http://127.0.0.1:${PUERTO}/api/salud`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { PUERTO: String(PUERTO), THEMEX_DATOS: './e2e/.datos' },
  },
});
