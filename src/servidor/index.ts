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
import { leerFuentesInstaladas } from './fuentes';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUERTO = Number(process.env.PUERTO ?? 8795);
const PRODUCCION = process.env.NODE_ENV === 'production';
const DATOS = path.resolve(process.env.THEMEX_DATOS ?? path.join(RAIZ, 'datos'));

const almacen = crearAlmacen(DATOS);
// Si falla (por ejemplo, falta node_modules) no tumba el servidor: /fuentes/catalogo.css responde una hoja vacía.
const fuentesInstaladas = leerFuentesInstaladas(RAIZ).catch((e: unknown) => {
  console.error('No se pudieron leer las fuentes instaladas:', e);
  return { css: '/* sin fuentes: falta instalar las dependencias (npm install) */\n', fuentes: [] };
});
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

/**
 * Archivos de fuente (Fontsource, licencias libres) para la app y la vitrina.
 * /fuentes/<paquete>/<archivo>.woff2 → node_modules/@fontsource(-variable)/<paquete>/files/<archivo>.woff2
 * Lleva CORS abierto porque la vitrina es un iframe aislado (origen opaco) y los navegadores piden fuentes con CORS.
 */
async function fuente(req: http.IncomingMessage, res: http.ServerResponse) {
  if (new URL(req.url ?? '/', 'http://local').pathname === '/fuentes/catalogo.css') {
    const { css } = await fuentesInstaladas;
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
    return void res.end(css);
  }
  const m = /^\/fuentes\/(variable\/)?([a-z0-9-]+)\/([a-z0-9-]+\.woff2)$/.exec(new URL(req.url ?? '/', 'http://local').pathname);
  if (!m) return void res.writeHead(404).end();
  const [, variable, paquete, archivo] = m;
  const ruta = path.join(RAIZ, 'node_modules', variable ? '@fontsource-variable' : '@fontsource', paquete!, 'files', archivo!);
  try {
    const cuerpo = await readFile(ruta);
    res.writeHead(200, {
      'Content-Type': 'font/woff2',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    res.end(cuerpo);
  } catch {
    res.writeHead(404).end();
  }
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
    } else if ((req.url ?? '').startsWith('/fuentes/')) {
      void fuente(req, res);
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
