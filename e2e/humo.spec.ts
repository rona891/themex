import { expect, test, type Page } from '@playwright/test';

const vitrina = (page: Page) => page.frameLocator('iframe[title="Vitrina del tema"]');

async function temaNuevo(page: Page) {
  await page.goto('/');
  await page.getByRole('main').getByRole('button', { name: 'Nuevo tema' }).click();
  await expect(page.getByLabel('Nombre del tema')).toHaveValue(/^Tema nuevo( \d+)?$/);
}

test('recorrer el asistente: contexto → personalidad → paleta → forma', async ({ page }) => {
  await temaNuevo(page);

  // Contexto
  await expect(page.getByRole('heading', { name: 'Contexto' })).toBeVisible();
  await page.getByText('Una app para trabajar').click();
  await page.getByText('Mucha: tablas y listas largas').click();
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Personalidad: primero las recomendadas para trabajar
  await expect(page.getByRole('heading', { name: 'Personalidad' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Van bien con lo que contaste' })).toContainText('Empresarial sobria');
  const boton = vitrina(page).locator('.boton.principal').first();
  const antes = await boton.evaluate((b) => getComputedStyle(b).backgroundColor);
  await page.getByRole('button', { name: /Brutalista/ }).click();
  await expect.poll(() => boton.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe(antes);
  await expect(vitrina(page).locator('.tarjeta').first()).toHaveCSS('border-radius', '0px');
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Paleta: cambiar el color principal cambia el botón de la vitrina
  await expect(page.getByRole('heading', { name: 'Paleta' })).toBeVisible();
  const enBrutalista = await boton.evaluate((b) => getComputedStyle(b).backgroundColor);
  await page.getByRole('button', { name: 'Alternativa 2' }).click();
  await expect.poll(() => boton.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe(enBrutalista);
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Forma
  await expect(page.getByRole('heading', { name: 'Forma' })).toBeVisible();
  const tarjeta = vitrina(page).locator('.tarjeta').first();
  await page.getByLabel('Esquinas de tarjetas y ventanas (en píxeles)').fill('18');
  await expect(tarjeta).toHaveCSS('border-radius', '18px');
  await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible();

  // Deshacer vuelve atrás
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(tarjeta).toHaveCSS('border-radius', '0px');

  // Al volver a abrir el tema, retoma donde quedó y con lo elegido
  await page.reload();
  await page.getByRole('navigation', { name: 'Temas' }).getByRole('button', { name: 'Tema nuevo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Forma' })).toBeVisible();
});

test('seguir sin elegir personalidad la saltea y la paleta muestra todos los colores', async ({ page }) => {
  await temaNuevo(page);
  await page.getByRole('button', { name: 'Seguir' }).click();
  await page.getByRole('button', { name: 'Seguir sin elegir' }).click();
  await expect(page.getByRole('heading', { name: 'Paleta' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Opción \d+$/ })).toHaveCount(11);
});

test('los temas nuevos no repiten nombre', async ({ page }) => {
  await temaNuevo(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Nuevo tema' }).click();
  await expect(page.getByLabel('Nombre del tema')).toHaveValue(/^Tema nuevo \d+$/);
});

test('en oscuro, los controles nativos de themex se pintan oscuros', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await temaNuevo(page);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

test('modo oscuro cambia el fondo de la vitrina', async ({ page }) => {
  await temaNuevo(page);
  const body = vitrina(page).locator('body');
  const claro = await body.evaluate((b) => getComputedStyle(b).backgroundColor);
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await expect.poll(() => body.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe(claro);
});

test('la API rechaza pedidos de otros sitios', async ({ request }) => {
  const r = await request.post('/api/temas', { headers: { Origin: 'https://sitio-malo.example' }, data: {} });
  expect(r.status()).toBe(403);
});
