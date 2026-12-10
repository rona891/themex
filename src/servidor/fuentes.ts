/**
 * Arma la hoja de fuentes (@font-face) leyendo los paquetes de Fontsource instalados (todos con licencia OFL-1.1).
 * No se escribe nada a mano: los grosores y archivos salen de los propios paquetes. Solo el subconjunto "latin"
 * (incluye á é í ó ú ñ ü ¿ ¡), en estilo normal. El nombre "X Variable" se publica como "X" (así lo nombran los temas).
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export interface FuenteInstalada {
  familia: string;
  paquete: string;
  variable: boolean;
  /** "100 900" en las variables; "400", "700"… en las comunes. */
  pesos: string[];
  licencia: string;
}

const BLOQUE = /\/\*[^*]*\*\/\s*@font-face\s*\{([^}]*)\}/g;

function procesarCss(css: string, paquete: string, variable: boolean): { reglas: string[]; familia: string | null; pesos: string[] } {
  const reglas: string[] = [];
  const pesos: string[] = [];
  let familia: string | null = null;
  for (const [, cuerpo] of css.matchAll(BLOQUE)) {
    const url = /url\(\.\/files\/([a-z0-9-]+\.woff2)\)/.exec(cuerpo!)?.[1];
    if (!url || !/-latin-(?!ext)/.test(url) || !/-normal\.woff2$/.test(url)) continue;
    const fam = /font-family:\s*'([^']+)'/.exec(cuerpo!)?.[1]?.replace(/ Variable$/, '');
    const peso = /font-weight:\s*([0-9 ]+);/.exec(cuerpo!)?.[1]?.trim();
    const rango = /unicode-range:\s*([^;]+);/.exec(cuerpo!)?.[1];
    if (!fam || !peso) continue;
    familia = fam;
    pesos.push(peso);
    const ruta = `/fuentes/${variable ? 'variable/' : ''}${paquete}/${url}`;
    reglas.push(
      `@font-face{font-family:'${fam}';font-style:normal;font-display:swap;font-weight:${peso};` +
        `src:url(${ruta}) format('${variable ? 'woff2-variations' : 'woff2'}');${rango ? `unicode-range:${rango};` : ''}}`,
    );
  }
  return { reglas, familia, pesos };
}

export async function leerFuentesInstaladas(raiz: string): Promise<{ css: string; fuentes: FuenteInstalada[] }> {
  const pkg = JSON.parse(await readFile(path.join(raiz, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  const reglas: string[] = [];
  const fuentes: FuenteInstalada[] = [];
  for (const dep of Object.keys(pkg.dependencies ?? {}).sort()) {
    const m = /^@fontsource(-variable)?\/([a-z0-9-]+)$/.exec(dep);
    if (!m) continue;
    const variable = Boolean(m[1]);
    const paquete = m[2]!;
    const carpeta = path.join(raiz, 'node_modules', dep);
    const meta = JSON.parse(await readFile(path.join(carpeta, 'package.json'), 'utf8')) as { license?: string };
    // Variables: index.css (eje de grosor). Comunes: latin-<peso>.css de cada grosor.
    const archivos = variable ? ['index.css'] : (await readdir(carpeta)).filter((a) => /^latin-\d+\.css$/.test(a));
    let familia: string | null = null;
    const pesos: string[] = [];
    for (const archivo of archivos) {
      const r = procesarCss(await readFile(path.join(carpeta, archivo), 'utf8'), paquete, variable);
      reglas.push(...r.reglas);
      pesos.push(...r.pesos);
      familia ??= r.familia;
    }
    if (familia) fuentes.push({ familia, paquete, variable, pesos: [...new Set(pesos)], licencia: meta.license ?? '?' });
  }
  return { css: `/* Fuentes de themex (Fontsource, ${fuentes.length} familias, OFL-1.1) */\n${reglas.join('\n')}\n`, fuentes };
}
