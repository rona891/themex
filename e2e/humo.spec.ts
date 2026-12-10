import { expect, test } from '@playwright/test';

test('crear un tema, cambiar las esquinas y ver el cambio en la vitrina', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('button', { name: 'Nuevo tema' }).click();
  await expect(page.getByLabel('Nombre del tema')).toHaveValue('Tema nuevo');

  const vitrina = page.frameLocator('iframe[title="Vitrina del tema"]');
  const tarjeta = vitrina.locator('.tarjeta').first();
  await expect(tarjeta).toHaveCSS('border-radius', '6px');

  await page.getByLabel('Esquinas de tarjetas y modales (en píxeles)').fill('18');
  await expect(tarjeta).toHaveCSS('border-radius', '18px');

  // Se guarda solo.
  await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible();

  // Deshacer vuelve atrás.
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(tarjeta).toHaveCSS('border-radius', '6px');

  // Modo oscuro cambia el fondo de la vitrina.
  const fondoClaro = await vitrina.locator('body').evaluate((b) => getComputedStyle(b).backgroundColor);
  await page.getByRole('button', { name: 'Oscuro' }).click();
  await expect.poll(() => vitrina.locator('body').evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe(fondoClaro);
});

test('la API rechaza pedidos de otros sitios', async ({ request }) => {
  const r = await request.post('/api/temas', { headers: { Origin: 'https://sitio-malo.example' }, data: {} });
  expect(r.status()).toBe(403);
});
