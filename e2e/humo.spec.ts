import { expect, test, type Page } from '@playwright/test';

const vitrina = (page: Page) => page.frameLocator('iframe[title="Vitrina del tema"]');

async function temaNuevo(page: Page) {
  await page.goto('/');
  await page.getByRole('main').getByRole('button', { name: 'Nuevo tema' }).click();
  await expect(page.getByLabel('Nombre del tema')).toHaveValue(/^Tema nuevo( \d+)?$/);
}

test('recorrer el asistente: contexto → personalidad → paleta → letra → forma → sombras → movimiento', async ({ page }) => {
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

  // Letra: elegir una combinación cambia la letra de los títulos de la vitrina, y la fuente se descarga de verdad
  await expect(page.getByRole('heading', { name: 'Letra' })).toBeVisible();
  await page.getByRole('button', { name: /^Ver más letras/ }).click();
  await page.getByRole('button', { name: /^Revista/ }).click();
  const titulo = vitrina(page).locator('h2').first();
  await expect(titulo).toHaveCSS('font-family', /Fraunces/);
  await expect.poll(() => vitrina(page).locator('body').evaluate(() => document.fonts.check('16px "Fraunces"'))).toBe(true);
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
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Sombras
  await expect(page.getByRole('heading', { name: 'Sombras' })).toBeVisible();
  await page.getByRole('button', { name: /^Flotantes/ }).click();
  await expect(tarjeta).toHaveCSS('box-shadow', /14px/);
  await page.getByRole('button', { name: 'Seguir' }).click();

  // Movimiento
  await expect(page.getByRole('heading', { name: 'Movimiento' })).toBeVisible();
  await page.getByText('Sin animaciones').click();
  await expect(vitrina(page).locator('.mov-panel')).toHaveCSS('transition-duration', /^0s/);
  await page.getByText('Lenta', { exact: true }).click();
  await expect(vitrina(page).locator('.mov-panel')).toHaveCSS('transition-duration', /0\.42s/);
  await page.getByRole('button', { name: 'Listo' }).click();

  // Al volver a abrir el tema, retoma donde quedó y con lo elegido
  await page.reload();
  await page.getByRole('navigation', { name: 'Temas' }).getByRole('button', { name: 'Tema nuevo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Movimiento' })).toBeVisible();
});

test('las fuentes se sirven con permiso para la vitrina aislada', async ({ request }) => {
  const hoja = await request.get('/fuentes/catalogo.css');
  expect(hoja.ok()).toBe(true);
  const url = /url\((\/fuentes\/variable\/fraunces\/[^)]+)\)/.exec(await hoja.text())![1]!;
  const archivo = await request.get(url);
  expect(archivo.headers()['access-control-allow-origin']).toBe('*');
  expect(archivo.headers()['content-type']).toBe('font/woff2');
  expect((await request.get('/fuentes/variable/..%2F..%2Fpackage.json/x.woff2')).status()).toBe(404);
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

test('manijas: arrastrar la esquina de una tarjeta, solo en tarjetas o en todo el tema, y deshacer', async ({ page }) => {
  // Sin desplazamiento suave: la manija tiene que estar quieta para agarrarla.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await temaNuevo(page);
  const v = vitrina(page);
  const tarjeta = v.locator('[data-componente="tarjeta"] .tarjeta');
  const modal = v.locator('[data-componente="modal"] .modal');
  await expect(tarjeta).toHaveCSS('border-radius', '6px');

  await page.getByRole('button', { name: 'Ajustar con el mouse' }).click();
  await tarjeta.click();
  await expect(page.getByRole('region', { name: 'Ajustes de Tarjeta' })).toBeVisible();

  // Solo tarjetas: la manija de esquinas mueve la tarjeta y no el modal
  await page.getByRole('button', { name: 'Solo tarjetas' }).click();
  const manija = v.getByRole('button', { name: 'Esquinas' });
  const caja = (await manija.boundingBox())!;
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width / 2 + 7, caja.y + caja.height / 2 + 7, { steps: 5 });
  await page.mouse.up();
  await expect(tarjeta).toHaveCSS('border-radius', '20px');
  await expect(modal).toHaveCSS('border-radius', '6px');
  await expect(page.getByText('Solo tarjetas ·')).toBeVisible();

  // Con el número del panel, en todo el tema: cambian la tarjeta y el modal
  await page.getByRole('button', { name: 'Todo el tema' }).click();
  await page.getByRole('spinbutton', { name: 'Esquinas (en píxeles)' }).fill('12');
  await expect(tarjeta).toHaveCSS('border-radius', '12px');
  await expect(modal).toHaveCSS('border-radius', '12px');

  // Deshacer vuelve atrás de a un cambio entero (no de a un píxel)
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(tarjeta).toHaveCSS('border-radius', '20px');
  await expect(modal).toHaveCSS('border-radius', '6px');

  // Escape termina de ajustar y saca las manijas
  await page.keyboard.press('Escape');
  await expect(v.getByRole('button', { name: 'Esquinas' })).toHaveCount(0);
});
