/**
 * Tipografía: combinaciones de letras (de vault/investigacion/Biblioteca estética.md) y la escala de tamaños.
 * Todas las familias están instaladas (Fontsource, OFL-1.1); un test lo comprueba.
 */
import type { Tema, Token } from './tema';

export const RESPALDO = {
  sans: '"Segoe UI", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Cascadia Mono", Consolas, monospace',
} as const;
export type Familia = keyof typeof RESPALDO;

export interface Letra {
  nombre: string;
  tipo: Familia;
}

export interface Combinacion {
  id: string;
  nombre: string;
  /** Personalidades con las que mejor va (las recomendadas salen primero). */
  para: string[];
  titulos: Letra;
  texto: Letra;
  numeros: Letra;
}

const L = (nombre: string, tipo: Familia): Letra => ({ nombre, tipo });

export const COMBINACIONES: Combinacion[] = [
  { id: 'plex', nombre: 'Plex', para: ['empresarial'], titulos: L('IBM Plex Sans', 'sans'), texto: L('IBM Plex Sans', 'sans'), numeros: L('IBM Plex Mono', 'mono') },
  { id: 'publica', nombre: 'Pública', para: ['empresarial', 'densa'], titulos: L('Public Sans', 'sans'), texto: L('Public Sans', 'sans'), numeros: L('Martian Mono', 'mono') },
  { id: 'revista', nombre: 'Revista', para: ['editorial', 'organica'], titulos: L('Fraunces', 'serif'), texto: L('Newsreader', 'serif'), numeros: L('IBM Plex Mono', 'mono') },
  { id: 'instrumento', nombre: 'Instrumento', para: ['editorial', 'suiza'], titulos: L('Instrument Serif', 'serif'), texto: L('Instrument Sans', 'sans'), numeros: L('JetBrains Mono', 'mono') },
  { id: 'clasica', nombre: 'Clásica', para: ['editorial', 'lujo'], titulos: L('Playfair Display', 'serif'), texto: L('Source Serif 4', 'serif'), numeros: L('IBM Plex Mono', 'mono') },
  { id: 'cruda', nombre: 'Cruda', para: ['brutalista'], titulos: L('Archivo Black', 'sans'), texto: L('Archivo', 'sans'), numeros: L('Space Mono', 'mono') },
  { id: 'espacial', nombre: 'Espacial', para: ['brutalista', 'jugueton'], titulos: L('Space Grotesk', 'sans'), texto: L('Space Grotesk', 'sans'), numeros: L('Space Mono', 'mono') },
  { id: 'consola', nombre: 'Consola', para: ['terminal'], titulos: L('JetBrains Mono', 'mono'), texto: L('JetBrains Mono', 'mono'), numeros: L('JetBrains Mono', 'mono') },
  { id: 'marciana', nombre: 'Marciana', para: ['terminal', 'industrial'], titulos: L('Martian Mono', 'mono'), texto: L('IBM Plex Mono', 'mono'), numeros: L('IBM Plex Mono', 'mono') },
  { id: 'neon', nombre: 'Neón', para: ['cyberpunk'], titulos: L('Orbitron', 'sans'), texto: L('Chakra Petch', 'sans'), numeros: L('Share Tech Mono', 'mono') },
  { id: 'cuaderno', nombre: 'Cuaderno', para: ['papel'], titulos: L('Literata', 'serif'), texto: L('Literata', 'serif'), numeros: L('Courier Prime', 'mono') },
  { id: 'legible', nombre: 'Muy legible', para: ['nocturna', 'densa', 'infantil'], titulos: L('Onest', 'sans'), texto: L('Atkinson Hyperlegible', 'sans'), numeros: L('Fira Code', 'mono') },
  { id: 'redonda', nombre: 'Redonda', para: ['chill', 'jugueton'], titulos: L('Nunito', 'sans'), texto: L('Nunito', 'sans'), numeros: L('DM Mono', 'mono') },
  { id: 'pixel', nombre: 'Píxel', para: ['retro-mac'], titulos: L('Pixelify Sans', 'sans'), texto: L('Chivo Mono', 'mono'), numeros: L('Chivo Mono', 'mono') },
  { id: 'tecnica', nombre: 'Técnica', para: ['industrial'], titulos: L('Archivo Narrow', 'sans'), texto: L('Inconsolata', 'mono'), numeros: L('Inconsolata', 'mono') },
  { id: 'elegante', nombre: 'Elegante', para: ['lujo'], titulos: L('Bodoni Moda', 'serif'), texto: L('Jost', 'sans'), numeros: L('Jost', 'sans') },
  { id: 'grotesca', nombre: 'Grotesca', para: ['suiza', 'empresarial'], titulos: L('Schibsted Grotesk', 'sans'), texto: L('Hanken Grotesk', 'sans'), numeros: L('Geist Mono', 'mono') },
  { id: 'tierra', nombre: 'Tierra', para: ['organica', 'papel'], titulos: L('Fraunces', 'serif'), texto: L('Karla', 'sans'), numeros: L('Courier Prime', 'mono') },
  { id: 'dosmil', nombre: 'Dos mil', para: ['y2k'], titulos: L('Unbounded', 'sans'), texto: L('Manrope', 'sans'), numeros: L('Azeret Mono', 'mono') },
  { id: 'luminosa', nombre: 'Luminosa', para: ['vidrio', 'y2k'], titulos: L('Plus Jakarta Sans', 'sans'), texto: L('Manrope', 'sans'), numeros: L('Geist Mono', 'mono') },
  { id: 'geist', nombre: 'Precisa', para: ['densa', 'empresarial', 'vidrio'], titulos: L('Geist', 'sans'), texto: L('Geist', 'sans'), numeros: L('Geist Mono', 'mono') },
  { id: 'alegre', nombre: 'Alegre', para: ['jugueton'], titulos: L('Bricolage Grotesque', 'sans'), texto: L('Bricolage Grotesque', 'sans'), numeros: L('Space Mono', 'mono') },
  { id: 'infantil', nombre: 'Gruesa', para: ['infantil'], titulos: L('Fredoka', 'sans'), texto: L('Baloo 2', 'sans'), numeros: L('Baloo 2', 'sans') },
  { id: 'sistema', nombre: 'La de la compu', para: [], titulos: L('Iowan Old Style', 'serif'), texto: L('Segoe UI', 'sans'), numeros: L('Cascadia Mono', 'mono') },
];

/** Valor CSS de font-family con respaldo del sistema. */
export const familiaCss = (l: Letra) => `"${l.nombre}", ${RESPALDO[l.tipo]}`;

/** Todas las familias que usan las combinaciones (sin las del sistema). */
export const familiasUsadas = () => [...new Set(COMBINACIONES.filter((c) => c.id !== 'sistema').flatMap((c) => [c.titulos, c.texto, c.numeros].map((l) => l.nombre)))];

export function aplicarCombinacion(tema: Tema, c: Combinacion): Tema {
  const f = (l: Letra): Token => ({ tipo: 'fuente', valor: familiaCss(l) });
  return {
    ...tema,
    primitivos: { ...tema.primitivos, 'fuente-titulos': f(c.titulos), 'fuente-texto': f(c.texto), 'fuente-numeros': f(c.numeros) },
  };
}

/** Escalas: cuánto crece cada tamaño respecto del anterior. */
export const ESCALAS = [
  { id: 'compacta', nombre: 'Pareja', razon: 1.125 },
  { id: 'normal', nombre: 'Normal', razon: 1.2 },
  { id: 'amplia', nombre: 'Marcada', razon: 1.25 },
  { id: 'dramatica', nombre: 'Dramática', razon: 1.333 },
] as const;

/** Aplica el tamaño base del texto y la escala: chico = base/razón, grande = base·razón, título = base·razón³. */
export function aplicarTamanos(tema: Tema, base: number, razon: number): Tema {
  const d = (n: number): Token => ({ tipo: 'dimension', valor: `${Math.round(n)}px` });
  return {
    ...tema,
    semanticos: {
      ...tema.semanticos,
      'texto-chico': d(Math.max(11, base / razon)),
      'texto-normal': d(base),
      'texto-grande': d(base * razon),
      'texto-titulo': d(base * razon ** 3),
    },
  };
}

/** Lee el nombre de la primera familia de un valor font-family ('"Fraunces", Georgia…' → 'Fraunces'). */
export function primeraFamilia(valor: string | undefined): string | null {
  const m = /^\s*"([^"]+)"/.exec(valor ?? '');
  return m ? m[1]! : null;
}
