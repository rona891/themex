/**
 * Motor de manijas: qué se puede ajustar con el mouse en cada componente y cómo se guarda.
 *
 * Cada ajuste tiene dos destinos posibles:
 *  - "tema": cambia el valor general (semántico) que usan todos los componentes de ese tipo (p. ej. radio-contenedor);
 *  - "componente": guarda un valor propio del componente (capa componentes → `--tarjeta-radio`).
 * La vitrina lee primero el propio y, si no hay, el del tema: `var(--tarjeta-radio, var(--radio-contenedor))`.
 * Sumar una manija a otro componente es agregar una fila acá (y la variable en vitrina.ts), no programar de nuevo.
 */
import type { Tema, Token } from './tema';
import { resolver } from './tokens';

export const PROPIEDADES = ['radio', 'borde', 'relleno', 'sombra', 'texto'] as const;
export type Propiedad = (typeof PROPIEDADES)[number];
const esPropiedad = (v: unknown): v is Propiedad => typeof v === 'string' && (PROPIEDADES as readonly string[]).includes(v);
export type Alcance = 'tema' | 'componente';

export interface Ajustable {
  componente: string;
  /** Nombre en singular y plural, para la interfaz ("Solo tarjetas"). */
  nombre: string;
  plural: string;
  /** Elemento de la vitrina donde se dibujan las manijas. */
  selector: string;
  /** Propiedad → token semántico general que la gobierna. */
  props: Partial<Record<Propiedad, string>>;
}

export const AJUSTABLES: Ajustable[] = [
  { componente: 'boton', nombre: 'Botón', plural: 'botones', selector: '[data-componente="boton"] .boton.principal', props: { radio: 'radio-control', borde: 'borde-grosor', texto: 'texto-normal' } },
  { componente: 'campo', nombre: 'Campo', plural: 'campos', selector: '[data-componente="campo"] .entrada', props: { radio: 'radio-control', borde: 'borde-grosor', texto: 'texto-normal' } },
  { componente: 'tarjeta', nombre: 'Tarjeta', plural: 'tarjetas', selector: '[data-componente="tarjeta"] .tarjeta', props: { radio: 'radio-contenedor', borde: 'borde-grosor', relleno: 'relleno-contenedor', sombra: 'sombra-1' } },
  { componente: 'modal', nombre: 'Modal', plural: 'modales', selector: '[data-componente="modal"] .modal', props: { radio: 'radio-contenedor', borde: 'borde-grosor', relleno: 'relleno-contenedor', sombra: 'sombra-3' } },
  { componente: 'aviso', nombre: 'Aviso', plural: 'avisos', selector: '[data-componente="aviso"] .aviso-toast', props: { radio: 'radio-control', sombra: 'sombra-2' } },
];

export const buscarAjustable = (componente: string) => AJUSTABLES.find((a) => a.componente === componente);

/**
 * Token general que gobierna esa propiedad en ese componente, o null.
 * Solo propiedades de la lista cerrada y propias del objeto (nunca 'constructor', '__proto__'…: vienen de un iframe).
 */
export function tokenGeneral(componente: string, prop: unknown): string | null {
  const aj = buscarAjustable(componente);
  if (!aj || !esPropiedad(prop) || !Object.hasOwn(aj.props, prop)) return null;
  return aj.props[prop] ?? null;
}

/** Ajuste propio del componente en el tema, solo si existe de verdad (sin mirar la cadena de prototipos). */
function propioDe(tema: Tema, componente: string, prop: Propiedad): Token | undefined {
  const c = Object.hasOwn(tema.componentes, componente) ? tema.componentes[componente] : undefined;
  return c && Object.hasOwn(c, prop) ? c[prop] : undefined;
}

export interface MensajeManija {
  componente: string;
  prop: Propiedad;
  valor: number | PartesSombra;
  fin: boolean;
}

/** Revisa un mensaje que llega de la vitrina. Devuelve null si algo no cierra (nada se aplica). */
export function validarMensajeManija(d: unknown): MensajeManija | null {
  if (typeof d !== 'object' || d === null) return null;
  const m = d as Record<string, unknown>;
  if (typeof m.componente !== 'string' || tokenGeneral(m.componente, m.prop) === null) return null;
  const prop = m.prop as Propiedad;
  const finito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  let valor: number | PartesSombra;
  if (prop === 'sombra') {
    if (typeof m.valor !== 'object' || m.valor === null) return null;
    const v = m.valor as Record<string, unknown>;
    if (!finito(v.x) || !finito(v.y) || !finito(v.desenfoque) || !finito(v.intensidad)) return null;
    valor = { x: v.x, y: v.y, desenfoque: v.desenfoque, intensidad: v.intensidad };
  } else {
    if (!finito(m.valor)) return null;
    valor = m.valor;
  }
  return { componente: m.componente, prop, valor, fin: m.fin === true };
}

/** Límites y nombres de los ajustes de un solo número (en px). */
export const RANGOS: Record<Exclude<Propiedad, 'sombra'>, { nombre: string; min: number; max: number }> = {
  radio: { nombre: 'Esquinas', min: 0, max: 48 },
  borde: { nombre: 'Borde', min: 0, max: 6 },
  relleno: { nombre: 'Espacio interno', min: 0, max: 64 },
  texto: { nombre: 'Tamaño de letra', min: 11, max: 28 },
};

/** Una sombra en partes editables. Solo se edita la primera capa; el color se arma con el tono del acento. */
export interface PartesSombra {
  x: number;
  y: number;
  desenfoque: number;
  /** 0–100: cuánto se oscurece. */
  intensidad: number;
}

export const RANGOS_SOMBRA: Record<keyof PartesSombra, { nombre: string; min: number; max: number }> = {
  y: { nombre: 'Distancia', min: 0, max: 40 },
  x: { nombre: 'Dirección', min: -20, max: 20 },
  desenfoque: { nombre: 'Desenfoque', min: 0, max: 64 },
  intensidad: { nombre: 'Intensidad', min: 0, max: 60 },
};

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

export function leerPx(valor: string): number | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)px\s*$/.exec(valor);
  return m ? Number(m[1]) : valor.trim() === '0' ? 0 : null;
}

/** "0 4px 12px oklch(… / 0.12), …" → partes de la primera capa. "none" → sombra en cero. */
export function partesDeSombra(valor: string): PartesSombra {
  if (/^\s*none\s*$/.test(valor)) return { x: 0, y: 0, desenfoque: 0, intensidad: 0 };
  const capa = valor.split(/,(?![^(]*\))/)[0]!.trim();
  const nums = [...capa.replace(/\([^)]*\)/g, '').matchAll(/(-?\d+(?:\.\d+)?)(px)?/g)].map((m) => Number(m[1]));
  const alfa = /\/\s*(\d*\.?\d+)\s*\)/.exec(capa)?.[1];
  return {
    x: nums[0] ?? 0,
    y: nums[1] ?? 0,
    desenfoque: nums[2] ?? 0,
    intensidad: alfa ? Math.round(Number(alfa) * 100) : 15,
  };
}

/** Partes → token de sombra (claro y oscuro). En oscuro hace falta más intensidad para que se note. */
export function sombraDesdePartes(p: PartesSombra, tono: number): Token {
  if (p.intensidad === 0 || (p.x === 0 && p.y === 0 && p.desenfoque === 0)) return { tipo: 'sombra', valor: 'none' };
  const a = p.intensidad / 100;
  const base = `${p.x}px ${p.y}px ${p.desenfoque}px`;
  return {
    tipo: 'sombra',
    valor: `${base} oklch(22% 0.02 ${Math.round(tono)} / ${a.toFixed(2)})`,
    oscuro: `${base} oklch(0% 0 0 / ${Math.min(0.9, a * 2.5).toFixed(2)})`,
  };
}

/** Valor actual de un ajuste para un componente, y si es propio del componente o viene del tema. */
export function valorActual(tema: Tema, componente: string, prop: Propiedad): { valor: string; propio: boolean } {
  const propio = propioDe(tema, componente, prop);
  if (propio) return { valor: propio.valor, propio: true };
  const global = tokenGeneral(componente, prop);
  if (!global || !Object.hasOwn(tema.semanticos, global)) return { valor: '0px', propio: false };
  return { valor: resolver(tema, 'semanticos', global), propio: false };
}

export function numeroActual(tema: Tema, componente: string, prop: Exclude<Propiedad, 'sombra'>): number {
  return leerPx(valorActual(tema, componente, prop).valor) ?? RANGOS[prop].min;
}

export function sombraActual(tema: Tema, componente: string): PartesSombra {
  return partesDeSombra(valorActual(tema, componente, 'sombra').valor);
}

/** Aplica un ajuste. Los números se limitan a su rango. */
export function aplicarAjuste(
  tema: Tema,
  componente: string,
  prop: Propiedad,
  valor: number | PartesSombra,
  alcance: Alcance,
): Tema {
  const global = tokenGeneral(componente, prop);
  if (!global) return tema;

  let token: Token;
  if (prop === 'sombra') {
    const p = valor as PartesSombra;
    const r = RANGOS_SOMBRA;
    const limpio = {
      x: limitar(p.x, r.x.min, r.x.max),
      y: limitar(p.y, r.y.min, r.y.max),
      desenfoque: limitar(p.desenfoque, r.desenfoque.min, r.desenfoque.max),
      intensidad: limitar(p.intensidad, r.intensidad.min, r.intensidad.max),
    };
    token = sombraDesdePartes(limpio, tema.asistente.paleta?.acento.h ?? 42);
  } else {
    const r = RANGOS[prop];
    token = { tipo: 'dimension', valor: `${limitar(valor as number, r.min, r.max)}px` };
  }

  if (alcance === 'componente') {
    return { ...tema, componentes: { ...tema.componentes, [componente]: { ...tema.componentes[componente], [prop]: token } } };
  }
  // En todo el tema: cambia el general y, si este componente tenía uno propio de esa propiedad, se lo saca
  // (si no, el cambio no se vería en el componente que estás tocando).
  const sinPropio = quitarPropio(tema, componente, prop);
  return { ...sinPropio, semanticos: { ...sinPropio.semanticos, [global]: token } };
}

/** El componente vuelve a usar el valor del tema para esa propiedad. */
export function quitarPropio(tema: Tema, componente: string, prop: Propiedad): Tema {
  const actuales = Object.hasOwn(tema.componentes, componente) ? tema.componentes[componente] : undefined;
  if (!actuales || !propioDe(tema, componente, prop)) return tema;
  const { [prop]: _quitado, ...resto } = actuales;
  const componentes = { ...tema.componentes };
  if (Object.keys(resto).length) componentes[componente] = resto;
  else delete componentes[componente];
  return { ...tema, componentes };
}

/** Datos que necesita la vitrina para dibujar las manijas del componente elegido. */
export function datosManijas(tema: Tema, componente: string) {
  const aj = buscarAjustable(componente);
  if (!aj) return null;
  const valores: Partial<Record<Propiedad, number | PartesSombra>> = {};
  for (const prop of Object.keys(aj.props) as Propiedad[]) {
    valores[prop] = prop === 'sombra' ? sombraActual(tema, componente) : numeroActual(tema, componente, prop);
  }
  return { componente, selector: aj.selector, valores };
}
