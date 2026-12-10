/**
 * Capturas para el revisor visual: la app en PC y celular, con la vitrina en claro y oscuro.
 * Quedan en app/capturas/ (no van al repo). Correr con: npm run capturas
 */
import { test } from '@playwright/test';

const ANCHOS = { pc: { width: 1440, height: 900 }, celular: { width: 390, height: 844 } } as const;

for (const [nombreAncho, viewport] of Object.entries(ANCHOS)) {
  for (const modo of ['claro', 'oscuro'] as const) {
    test(`captura ${nombreAncho} ${modo}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: modo === 'oscuro' ? 'dark' : 'light' });
      await page.goto('/');
      await page.getByRole('main').getByRole('button', { name: 'Nuevo tema' }).click();
      await page.getByRole('button', { name: modo === 'oscuro' ? 'Oscuro' : 'Claro' }).click();
      if (nombreAncho === 'celular') await page.getByRole('button', { name: 'Celular' }).click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `capturas/app-${nombreAncho}-${modo}.png`, fullPage: true });
    });
  }
}
