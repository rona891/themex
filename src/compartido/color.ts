/**
 * Motor de color. Genera escalas de 12 pasos en OKLCH (claro y oscuro a la vez) con el "contrato" de Radix:
 *   1 fondo de la app · 2 fondo sutil · 3 fondo de componente · 4 hover · 5 presionado/seleccionado
 *   6 borde sutil · 7 borde de control · 8 borde fuerte/foco · 9 sólido (el color "puro") · 10 hover del sólido
 *   11 texto suave · 12 texto fuerte
 * Todo se ajusta al rango que puede mostrar una pantalla común (sRGB) bajando el croma, nunca recortando a lo bruto.
 */
import { clampChroma, converter, formatHex, parse, wcagContrast, type Oklch } from 'culori';

export interface ColorOklch {
  /** Luminosidad 0–1 */ l: number;
  /** Croma (intensidad) ~0–0.37 */ c: number;
  /** Tono 0–360 */ h: number;
}

/** Luminosidad de cada paso (índice 0 = paso 1). El paso 9 se reemplaza por el del color base. */
const L_CLARO = [0.993, 0.978, 0.955, 0.93, 0.905, 0.875, 0.835, 0.775, 0.62, 0.58, 0.5, 0.255];
const L_OSCURO = [0.17, 0.2, 0.245, 0.28, 0.315, 0.355, 0.415, 0.5, 0.62, 0.665, 0.79, 0.945];
/** Cuánto del croma base lleva cada paso (campana: poco en los extremos, todo en el sólido). */
const C_CLARO = [0.04, 0.1, 0.2, 0.3, 0.4, 0.5, 0.62, 0.78, 1, 0.97, 0.9, 0.45];
const C_OSCURO = [0.12, 0.16, 0.26, 0.34, 0.42, 0.5, 0.6, 0.74, 1, 0.97, 0.82, 0.3];

const aOklch = converter('oklch');

const redondear = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** "oklch(62.0% 0.150 42.0)", ya dentro de sRGB. */
export function aCss(color: ColorOklch): string {
  const ajustado = clampChroma({ mode: 'oklch', l: color.l, c: color.c, h: color.h }, 'oklch', 'rgb') as Oklch;
  const l = redondear((ajustado.l ?? 0) * 100, 1);
  const c = redondear(ajustado.c ?? 0, 3);
  const h = redondear(ajustado.h ?? color.h ?? 0, 1);
  return `oklch(${l}% ${c} ${h})`;
}

/** Lee cualquier color CSS ("#c2410c", "oklch(…)", "rgb(…)") a OKLCH. Devuelve null si no se entiende. */
export function leerColor(css: string): ColorOklch | null {
  const p = parse(css);
  if (!p) return null;
  const o = aOklch(p);
  if (!o) return null;
  return { l: o.l ?? 0, c: o.c ?? 0, h: Number.isFinite(o.h) ? (o.h as number) : 0 };
}

export function aHex(css: string): string {
  const p = parse(css);
  return p ? formatHex(p) : '#000000';
}

export interface Escala {
  claro: string[];
  oscuro: string[];
}

/**
 * Escala de 12 pasos a partir de un color base. El paso 9 es el color base (en claro y, casi igual, en oscuro),
 * así la "marca" no cambia entre modos. Para grises, pasar croma bajo (0–0.02).
 */
export function generarEscala(base: ColorOklch): Escala {
  // El sólido respeta la luminosidad pedida (quien llama decide si la ajusta por modo, ver aplicarPaleta).
  const lSolido = Math.min(Math.max(base.l, 0.2), 0.97);
  const claro = L_CLARO.map((l, i) => aCss({ l: i === 8 ? lSolido : i === 9 ? Math.max(lSolido - 0.05, 0.15) : l, c: base.c * C_CLARO[i]!, h: base.h }));
  const oscuro = L_OSCURO.map((l, i) =>
    aCss({ l: i === 8 ? lSolido : i === 9 ? Math.min(lSolido + 0.05, 0.98) : l, c: base.c * C_OSCURO[i]!, h: base.h }),
  );
  return { claro, oscuro };
}

/** Contraste WCAG 2 entre dos colores CSS (1 a 21). */
export function contraste(a: string, b: string): number {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return 1;
  return wcagContrast(pa, pb);
}

/** Entre blanco y el texto fuerte, el que mejor se lee sobre un fondo. */
export function mejorTextoSobre(fondo: string, opciones: string[]): string {
  return opciones.reduce((mejor, o) => (contraste(o, fondo) > contraste(mejor, fondo) ? o : mejor), opciones[0]!);
}
