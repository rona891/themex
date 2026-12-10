/**
 * Guarda los temas como archivos JSON (uno por tema) en una carpeta. Se pueden versionar, copiar y mirar a mano.
 * Todo lo que se lee o se escribe pasa por validarTema: un archivo roto nunca rompe la app.
 */
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { ID_TEMA, idDesdeNombre, validarTema, type Tema } from '../compartido/tema';
import { completarTema } from '../compartido/migrar';

export class ErrorAlmacen extends Error {
  constructor(
    message: string,
    readonly codigo: 'no-existe' | 'invalido' | 'id-invalido',
    readonly detalles: string[] = [],
  ) {
    super(message);
  }
}

export interface ResumenTema {
  id: string;
  nombre: string;
  personalidad: string | null;
  actualizado: string;
}

export function crearAlmacen(carpetaDatos: string) {
  const carpeta = path.join(carpetaDatos, 'temas');

  const ruta = (id: string) => {
    if (!ID_TEMA.test(id)) throw new ErrorAlmacen('Id de tema inválido', 'id-invalido');
    return path.join(carpeta, `${id}.json`);
  };

  async function leer(id: string): Promise<Tema> {
    let texto: string;
    try {
      texto = await readFile(ruta(id), 'utf8');
    } catch (e) {
      if (e instanceof ErrorAlmacen) throw e;
      throw new ErrorAlmacen('Ese tema no existe', 'no-existe');
    }
    let datos: unknown;
    try {
      datos = JSON.parse(texto);
    } catch {
      throw new ErrorAlmacen('El archivo del tema está dañado', 'invalido');
    }
    const r = validarTema(datos);
    if (!r.ok) throw new ErrorAlmacen('El archivo del tema no es válido', 'invalido', r.errores);
    return completarTema(r.tema);
  }

  /** Escritura atómica: primero a un archivo temporal y después se renombra. Un corte no deja el tema a medias. */
  async function guardar(datos: unknown): Promise<Tema> {
    const r = validarTema(datos);
    if (!r.ok) throw new ErrorAlmacen('El tema no es válido', 'invalido', r.errores);
    const tema = { ...r.tema, actualizado: new Date().toISOString() };
    const destino = ruta(tema.id);
    await mkdir(carpeta, { recursive: true });
    const temporal = `${destino}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporal, JSON.stringify(tema, null, 2) + '\n', 'utf8');
      await rename(temporal, destino);
    } catch (e) {
      await rm(temporal, { force: true });
      throw e;
    }
    return tema;
  }

  /** Lista los temas válidos (los dañados se informan aparte, no rompen la lista). */
  async function listar(): Promise<{ temas: ResumenTema[]; danados: string[] }> {
    let archivos: string[];
    try {
      archivos = (await readdir(carpeta)).filter((a) => a.endsWith('.json'));
    } catch {
      return { temas: [], danados: [] };
    }
    const temas: ResumenTema[] = [];
    const danados: string[] = [];
    for (const archivo of archivos) {
      const id = archivo.slice(0, -'.json'.length);
      try {
        const t = await leer(id);
        temas.push({ id: t.id, nombre: t.nombre, personalidad: t.personalidad, actualizado: t.actualizado });
      } catch {
        danados.push(archivo);
      }
    }
    temas.sort((a, b) => b.actualizado.localeCompare(a.actualizado));
    return { temas, danados };
  }

  async function duplicar(id: string, nombre?: string): Promise<Tema> {
    const original = await leer(id);
    const nuevoNombre = (nombre?.trim() || `${original.nombre} (copia)`).slice(0, 80);
    const ahora = new Date().toISOString();
    return guardar({ ...structuredClone(original), id: idDesdeNombre(nuevoNombre), nombre: nuevoNombre, creado: ahora, actualizado: ahora });
  }

  /** No borra: mueve el archivo a datos/papelera/ (se puede recuperar a mano). */
  async function mandarAPapelera(id: string): Promise<void> {
    const origen = ruta(id);
    await leer(id); // confirma que existe y es válido
    const papelera = path.join(carpetaDatos, 'papelera');
    await mkdir(papelera, { recursive: true });
    await rename(origen, path.join(papelera, `${id}.${Date.now()}.json`));
  }

  return { carpeta, leer, guardar, listar, duplicar, mandarAPapelera };
}

export type Almacen = ReturnType<typeof crearAlmacen>;
