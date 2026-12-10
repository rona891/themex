/**
 * API local de themex. Todo bajo /api. Respuestas JSON; los errores, con un mensaje en castellano para mostrar.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { crearTemaSemilla } from '../compartido/semilla';
import { ErrorAlmacen, type Almacen } from './almacen';

const LIMITE_CUERPO = 2 * 1024 * 1024;

class ErrorHttp extends Error {
  constructor(
    readonly estado: number,
    message: string,
    readonly detalles: string[] = [],
  ) {
    super(message);
  }
}

function responder(res: ServerResponse, estado: number, cuerpo: unknown) {
  const texto = JSON.stringify(cuerpo);
  res.writeHead(estado, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(texto),
  });
  res.end(texto);
}

async function leerCuerpo(req: IncomingMessage): Promise<unknown> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > LIMITE_CUERPO) throw new ErrorHttp(413, 'El pedido es demasiado grande');
    partes.push(parte as Buffer);
  }
  if (!total) return {};
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch {
    throw new ErrorHttp(400, 'El pedido no es JSON válido');
  }
}

/**
 * Solo se aceptan pedidos de la propia app. Evita que una página cualquiera abierta en el navegador
 * le pegue a la API local (los navegadores mandan Origin en los POST/PUT/DELETE de otros sitios).
 */
function origenPermitido(req: IncomingMessage): boolean {
  // Host local (protege contra "DNS rebinding": un dominio ajeno que apunta a 127.0.0.1).
  const host = (req.headers.host ?? '').replace(/:\d+$/, '');
  if (host !== '127.0.0.1' && host !== 'localhost') return false;
  const origen = req.headers.origin;
  if (!origen) return true;
  try {
    const u = new URL(origen);
    return (u.hostname === '127.0.0.1' || u.hostname === 'localhost') && u.host === req.headers.host;
  } catch {
    return false;
  }
}

/** "Tema nuevo", y si ya existe, "Tema nuevo 2", "Tema nuevo 3"… (para que se distingan en la lista). */
async function nombreLibre(almacen: Almacen, nombre: string): Promise<string> {
  const usados = new Set((await almacen.listar()).temas.map((t) => t.nombre));
  if (!usados.has(nombre)) return nombre;
  for (let n = 2; ; n++) if (!usados.has(`${nombre} ${n}`)) return `${nombre} ${n}`;
}

export function crearApi(almacen: Almacen) {
  return async function manejar(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      if (!origenPermitido(req)) throw new ErrorHttp(403, 'Pedido de otro sitio');
      const url = new URL(req.url ?? '/', 'http://local');
      const partes = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); // ['api', 'temas', id?, accion?]
      const metodo = req.method ?? 'GET';

      if (partes[1] === 'salud' && partes.length === 2 && metodo === 'GET') {
        return responder(res, 200, { ok: true });
      }

      if (partes[1] === 'temas') {
        const [, , id, accion] = partes;
        if (!id) {
          if (metodo === 'GET') return responder(res, 200, await almacen.listar());
          if (metodo === 'POST') {
            const cuerpo = (await leerCuerpo(req)) as { nombre?: unknown };
            const pedido = typeof cuerpo.nombre === 'string' && cuerpo.nombre.trim() ? cuerpo.nombre.trim().slice(0, 74) : 'Tema nuevo';
            return responder(res, 201, await almacen.guardar(crearTemaSemilla(await nombreLibre(almacen, pedido))));
          }
        } else if (!accion) {
          if (metodo === 'GET') return responder(res, 200, await almacen.leer(id));
          if (metodo === 'PUT') {
            const cuerpo = (await leerCuerpo(req)) as { id?: unknown };
            if (cuerpo.id !== id) throw new ErrorHttp(400, 'El id del tema no coincide con la dirección');
            await almacen.leer(id); // solo se actualizan temas que existen
            return responder(res, 200, await almacen.guardar(cuerpo));
          }
          if (metodo === 'DELETE') {
            await almacen.mandarAPapelera(id);
            return responder(res, 200, { ok: true });
          }
        } else if (accion === 'duplicar' && metodo === 'POST') {
          const cuerpo = (await leerCuerpo(req)) as { nombre?: unknown };
          return responder(res, 201, await almacen.duplicar(id, typeof cuerpo.nombre === 'string' ? cuerpo.nombre : undefined));
        }
      }
      throw new ErrorHttp(404, 'No existe esa dirección');
    } catch (e) {
      if (e instanceof ErrorHttp) return responder(res, e.estado, { error: e.message, detalles: e.detalles });
      if (e instanceof ErrorAlmacen) {
        const estado = e.codigo === 'no-existe' ? 404 : 400;
        return responder(res, estado, { error: e.message, detalles: e.detalles });
      }
      console.error(e);
      return responder(res, 500, { error: 'Algo falló en el servidor' });
    }
  };
}
