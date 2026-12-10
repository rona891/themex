/**
 * Capturas para el revisor visual: cada paso del asistente, en PC y celular, claro y oscuro.
 * Quedan en app/capturas/ (no van al repo). Correr con: npm run capturas
 */
import { test, type Page } from '@playwright/test';

const ANCHOS = { pc: { width: 1440, height: 900 }, celular: { width: 390, height: 844 } } as const;

async function capturar(page: Page, nombre: string) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: `capturas/${nombre}.png`, fullPage: true });
}

for (const [ancho, viewport] of Object.entries(ANCHOS)) {
  for (const modo of ['claro', 'oscuro'] as const) {
    test(`pasos ${ancho} ${modo}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: modo === 'oscuro' ? 'dark' : 'light' });
      await page.goto('/');
      await page.getByRole('main').getByRole('button', { name: 'Nuevo tema' }).click();
      if (ancho === 'celular') await page.getByRole('button', { name: 'Celular', exact: true }).click();

      await page.getByText('Una app para trabajar').click();
      await capturar(page, `${ancho}-${modo}-1-contexto`);
      await page.getByRole('button', { name: 'Seguir' }).click();

      await capturar(page, `${ancho}-${modo}-2-personalidad`);
      await page.getByRole('button', { name: /Editorial/ }).click();
      await page.getByRole('button', { name: modo === 'oscuro' ? 'Oscuro' : 'Claro', exact: true }).click();
      await capturar(page, `${ancho}-${modo}-3-personalidad-elegida`);
      await page.getByRole('button', { name: 'Seguir' }).click();

      await capturar(page, `${ancho}-${modo}-4-paleta`);
      await page.getByRole('button', { name: 'Seguir' }).click();
      await page.waitForTimeout(600); // que carguen las letras
      await capturar(page, `${ancho}-${modo}-5-letra`);
      await page.getByRole('button', { name: 'Seguir' }).click();
      await capturar(page, `${ancho}-${modo}-5b-forma`);
      await page.getByRole('button', { name: 'Seguir' }).click();
      await capturar(page, `${ancho}-${modo}-5c-sombras`);
      await page.getByRole('button', { name: 'Seguir' }).click();
      await capturar(page, `${ancho}-${modo}-5d-movimiento`);

      // Etapa 3: ajustar con el mouse (tarjeta elegida, con sus manijas)
      await page.getByRole('button', { name: 'Ajustar con el mouse' }).click();
      await capturar(page, `${ancho}-${modo}-6-ajustar`);
      const tarjeta = page.frameLocator('iframe[title="Vitrina del tema"]').locator('[data-componente="tarjeta"] .tarjeta');
      await tarjeta.scrollIntoViewIfNeeded();
      await tarjeta.click();
      await capturar(page, `${ancho}-${modo}-6b-ajustar-tarjeta`);
      await page.keyboard.press('Escape');
      // La vitrina sola (en la captura de página completa, si queda fuera de pantalla no se pinta).
      await page.locator('iframe[title="Vitrina del tema"]').scrollIntoViewIfNeeded();
      await page.locator('.vitrina-marco').screenshot({ path: `capturas/${ancho}-${modo}-6-vitrina.png` });
    });
  }
}
