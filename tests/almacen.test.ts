import { mkdtemp, readdir, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { crearTemaSemilla } from '../src/compartido/semilla';
import { crearAlmacen, ErrorAlmacen, type Almacen } from '../src/servidor/almacen';
import { reductorHistorial, inicialHistorial } from '../src/web/historial';

let carpeta: string;
let almacen: Almacen;

beforeEach(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), 'themex-test-'));
  almacen = crearAlmacen(carpeta);
});
afterEach(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

describe('almacén de temas', () => {
  it('guarda, lee y lista', async () => {
    const t = await almacen.guardar(crearTemaSemilla('Serio'));
    expect((await almacen.leer(t.id)).nombre).toBe('Serio');
    const { temas, danados } = await almacen.listar();
    expect(temas.map((x) => x.id)).toEqual([t.id]);
    expect(danados).toEqual([]);
  });

  it('no guarda un tema inválido y explica por qué', async () => {
    const malo = { ...crearTemaSemilla('X'), nombre: '' };
    await expect(almacen.guardar(malo)).rejects.toMatchObject({ codigo: 'invalido' });
  });

  it('un archivo dañado no rompe la lista', async () => {
    await almacen.guardar(crearTemaSemilla('Bueno'));
    await writeFile(path.join(almacen.carpeta, 'roto-1234.json'), '{ esto no es json');
    const { temas, danados } = await almacen.listar();
    expect(temas).toHaveLength(1);
    expect(danados).toEqual(['roto-1234.json']);
  });

  it('rechaza ids que intentan salir de la carpeta', async () => {
    await expect(almacen.leer('../secreto')).rejects.toBeInstanceOf(ErrorAlmacen);
  });

  it('duplicar crea un tema nuevo con otro id y el mismo contenido', async () => {
    const t = await almacen.guardar(crearTemaSemilla('Original'));
    const copia = await almacen.duplicar(t.id);
    expect(copia.id).not.toBe(t.id);
    expect(copia.nombre).toBe('Original (copia)');
    expect(copia.semanticos).toEqual(t.semanticos);
  });

  it('mandar a la papelera no borra: mueve el archivo', async () => {
    const t = await almacen.guardar(crearTemaSemilla('Chau'));
    await almacen.mandarAPapelera(t.id);
    expect((await almacen.listar()).temas).toEqual([]);
    expect(await readdir(path.join(carpeta, 'papelera'))).toHaveLength(1);
  });

  it('no deja archivos temporales', async () => {
    await mkdir(almacen.carpeta, { recursive: true });
    await almacen.guardar(crearTemaSemilla('A'));
    expect((await readdir(almacen.carpeta)).filter((a) => a.endsWith('.tmp'))).toEqual([]);
  });
});

describe('historial', () => {
  const r = reductorHistorial<number>;
  it('deshace y rehace', () => {
    let s = inicialHistorial(0);
    s = r(s, { tipo: 'cambiar', valor: 1, ahora: 0 });
    s = r(s, { tipo: 'cambiar', valor: 2, ahora: 10_000 });
    s = r(s, { tipo: 'deshacer' });
    expect(s.presente).toBe(1);
    s = r(s, { tipo: 'rehacer' });
    expect(s.presente).toBe(2);
  });

  it('agrupa un arrastre (misma clave, seguido) en un solo paso', () => {
    let s = inicialHistorial(0);
    for (let i = 1; i <= 20; i++) s = r(s, { tipo: 'cambiar', valor: i, clave: 'radio', ahora: i * 16 });
    expect(s.pasado).toEqual([0]);
    s = r(s, { tipo: 'deshacer' });
    expect(s.presente).toBe(0);
  });

  it('un cambio nuevo borra lo que se podía rehacer', () => {
    let s = inicialHistorial(0);
    s = r(s, { tipo: 'cambiar', valor: 1, ahora: 0 });
    s = r(s, { tipo: 'deshacer' });
    s = r(s, { tipo: 'cambiar', valor: 5, ahora: 10_000 });
    expect(s.futuro).toEqual([]);
  });
});

describe('temas de versiones anteriores', () => {
  it('al leerlo se completan los valores nuevos sin tocar los del usuario', async () => {
    const { completarTema } = await import('../src/compartido/migrar');
    const { revisarAlias } = await import('../src/compartido/tokens');
    const t = crearTemaSemilla('Viejo');
    delete t.semanticos['peso-titulos'];
    delete t.semanticos['acento-hover'];
    delete t.primitivos['acento-10'];
    t.semanticos['radio-control'] = { tipo: 'dimension', valor: '11px' };
    await almacen.guardar(t);
    const leido = await almacen.leer(t.id);
    expect(leido.semanticos['peso-titulos']).toBeDefined();
    expect(leido.semanticos['acento-hover']).toBeDefined();
    expect(revisarAlias(leido)).toEqual([]);
    expect(leido.semanticos['radio-control']!.valor).toBe('11px');
    expect(completarTema(leido)).toBe(leido); // si no falta nada, devuelve el mismo
  });
});
