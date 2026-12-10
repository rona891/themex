/**
 * Servidor local de themex. Solo escucha en 127.0.0.1.
 *  - /api/…  la API (temas, y después buzón y export).
 *  - el resto: en desarrollo, Vite (con recarga en vivo); en producción, los archivos de dist/.
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearAlmacen } from './almacen';
import { crearApi } from './api';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUERTO = Number(process.env.PUERTO ?? 8795);
const PRODUCCION = process.env.NODE_ENV === 'production';
const DATOS = path.resolve(process.env.THEMEX_DATOS ?? path.join(RAIZ, 'datos'));

const almacen = crearAlmacen(DATOS);
const api = crearApi(almacen);

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

async function estatico(req: http.IncomingMessage, res: http.ServerResponse) {
  const dist = path.join(RAIZ, 'dist');
  const pedido = decodeURIComponent(new URL(req.url ?? '/', 'http://local').pathname);
  let archivo = path.join(dist, pedido);
  if (!archivo.startsWith(dist + path.sep)) archivo = path.join(dist, 'index.html');
  try {
    if (!(await stat(archivo)).isFile()) throw new Error();
  } catch {
    archivo = path.join(dist, 'index.html'); // la app es de una sola página
  }
  const cuerpo = await readFile(archivo);
  const largaDuracion = archivo.includes(`${path.sep}assets${path.sep}`);
  res.writeHead(200, {
    'Content-Type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream',
    'Cache-Control': largaDuracion ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  res.end(cuerpo);
}

async function iniciar() {
  let vite: import('vite').ViteDevServer | undefined;
  if (!PRODUCCION) {
    const { createServer } = await import('vite');
    vite = await createServer({
      configFile: path.join(RAIZ, 'vite.config.ts'),
      server: { middlewareMode: true, hmr: { port: PUERTO + 10000 } },
      appType: 'spa',
    });
  }

  const servidor = http.createServer((req, res) => {
    if ((req.url ?? '').startsWith('/api/')) {
      void api(req, res);
    } else if (vite) {
      vite.middlewares(req, res);
    } else {
      estatico(req, res).catch((e) => {
        console.error(e);
        res.writeHead(500).end('Error');
      });
    }
  });

  servidor.listen(PUERTO, '127.0.0.1', () => {
    console.log(`themex en http://127.0.0.1:${PUERTO}  (${PRODUCCION ? 'producción' : 'desarrollo'})`);
    console.log(`Temas guardados en ${almacen.carpeta}`);
  });

  const cerrar = async () => {
    servidor.close();
    await vite?.close();
    process.exit(0);
  };
  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
}

void iniciar();
