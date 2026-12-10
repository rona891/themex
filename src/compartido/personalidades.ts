/**
 * Las personalidades de base (de vault/investigacion/Biblioteca estética.md). Cada una es un preset COMPLETO:
 * color + letra + forma + sombra + movimiento. Lo que define una personalidad es la combinación, no solo la paleta.
 * Ninguna usa el combo del "estilo IA" (Inter + índigo/violeta + radio 16 + sombra suave + gradiente).
 *
 * Las fuentes se nombran con alternativas del sistema; los archivos de fuente se suman en la etapa 2.
 */
import type { ColorOklch } from './color';
import type { Neutro } from './aplicar';

export type EstiloSombra = 'ninguna' | 'minima' | 'suave' | 'difusa' | 'dura' | 'brillo';

export interface Personalidad {
  id: string;
  nombre: string;
  /** Una línea, en criollo: para qué tipo de app va bien. */
  descripcion: string;
  acento: ColorOklch;
  /** Otros acentos que combinan con esta personalidad (se ofrecen en el paso Paleta). */
  acentosAlternativos: ColorOklch[];
  neutro: Neutro;
  /** Se muestra en oscuro de entrada (el tema igual tiene los dos modos). */
  oscuroPorDefecto: boolean;
  fuentes: { titulos: string; texto: string; numeros: string };
  /** Peso de los títulos. */
  pesoTitulos: number;
  forma: { radioControl: number; radioContenedor: number; borde: number };
  sombra: EstiloSombra;
  movimiento: { rapida: number; normal: number; curva: string };
}

const SANS = '"Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const MONO = '"Cascadia Mono", Consolas, monospace';
const f = (nombre: string, respaldo: string) => `"${nombre}", ${respaldo}`;
const c = (l: number, cr: number, h: number): ColorOklch => ({ l, c: cr, h });

const PRODUCTIVA = 'cubic-bezier(0.2, 0, 0.38, 0.9)'; // IBM Carbon, "productive"
const EXPRESIVA = 'cubic-bezier(0.4, 0.14, 0.3, 1)'; // IBM Carbon, "expressive"
const SALIDA = 'cubic-bezier(0.2, 0, 0, 1)';
const REBOTE = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const SECA = 'steps(2, end)';

export const PERSONALIDADES: Personalidad[] = [
  {
    id: 'empresarial',
    nombre: 'Empresarial sobria',
    descripcion: 'Seria y clara. Para sistemas de gestión que se usan todo el día.',
    acento: c(0.5, 0.09, 215),
    acentosAlternativos: [c(0.5, 0.1, 160), c(0.48, 0.12, 255), c(0.5, 0.1, 25)],
    neutro: 'frio',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('IBM Plex Sans', SANS), texto: f('IBM Plex Sans', SANS), numeros: f('IBM Plex Mono', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 4, radioContenedor: 6, borde: 1 },
    sombra: 'minima',
    movimiento: { rapida: 100, normal: 180, curva: PRODUCTIVA },
  },
  {
    id: 'editorial',
    nombre: 'Editorial',
    descripcion: 'Como una revista: papel, tinta y buena letra. Para leer y mostrar contenido.',
    acento: c(0.5, 0.15, 32),
    acentosAlternativos: [c(0.45, 0.1, 150), c(0.42, 0.12, 260), c(0.55, 0.12, 70)],
    neutro: 'calido',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Fraunces', SERIF), texto: f('Newsreader', SERIF), numeros: f('IBM Plex Mono', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 2, radioContenedor: 2, borde: 1 },
    sombra: 'ninguna',
    movimiento: { rapida: 180, normal: 320, curva: EXPRESIVA },
  },
  {
    id: 'brutalista',
    nombre: 'Brutalista',
    descripcion: 'Cruda y directa: blanco, negro y un color que grita.',
    acento: c(0.88, 0.17, 100),
    acentosAlternativos: [c(0.6, 0.23, 28), c(0.55, 0.2, 260), c(0.75, 0.2, 145)],
    neutro: 'neutro',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Archivo Black', SANS), texto: f('Archivo', SANS), numeros: f('Space Mono', MONO) },
    pesoTitulos: 800,
    forma: { radioControl: 0, radioContenedor: 0, borde: 2 },
    sombra: 'dura',
    movimiento: { rapida: 60, normal: 100, curva: SECA },
  },
  {
    id: 'jugueton',
    nombre: 'Juguetona',
    descripcion: 'Colores alegres, bordes marcados y un rebote corto. Para apps simpáticas.',
    acento: c(0.72, 0.16, 350),
    acentosAlternativos: [c(0.8, 0.13, 170), c(0.85, 0.15, 95), c(0.65, 0.16, 280)],
    neutro: 'calido',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Bricolage Grotesque', SANS), texto: f('Bricolage Grotesque', SANS), numeros: f('Space Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 10, radioContenedor: 14, borde: 2 },
    sombra: 'dura',
    movimiento: { rapida: 140, normal: 260, curva: REBOTE },
  },
  {
    id: 'terminal',
    nombre: 'Terminal',
    descripcion: 'Pantalla de consola: fondo oscuro, verde fósforo y todo monoespaciado.',
    acento: c(0.78, 0.18, 145),
    acentosAlternativos: [c(0.8, 0.15, 75), c(0.78, 0.12, 200), c(0.75, 0.15, 25)],
    neutro: 'tintado',
    oscuroPorDefecto: true,
    fuentes: { titulos: f('JetBrains Mono', MONO), texto: f('JetBrains Mono', MONO), numeros: f('JetBrains Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 0, radioContenedor: 0, borde: 1 },
    sombra: 'ninguna',
    movimiento: { rapida: 0, normal: 80, curva: SECA },
  },
  {
    id: 'cyberpunk',
    nombre: 'Cyberpunk',
    descripcion: 'Neón sobre noche: magenta, cian y brillo. Para algo que tiene que impactar.',
    acento: c(0.7, 0.25, 340),
    acentosAlternativos: [c(0.85, 0.15, 195), c(0.9, 0.19, 105), c(0.65, 0.25, 300)],
    neutro: 'tintado',
    oscuroPorDefecto: true,
    fuentes: { titulos: f('Orbitron', SANS), texto: f('Chakra Petch', SANS), numeros: f('Share Tech Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 0, radioContenedor: 2, borde: 1 },
    sombra: 'brillo',
    movimiento: { rapida: 80, normal: 140, curva: PRODUCTIVA },
  },
  {
    id: 'papel',
    nombre: 'Papel',
    descripcion: 'Cálida y analógica, como un cuaderno con lapicera azul.',
    acento: c(0.45, 0.13, 260),
    acentosAlternativos: [c(0.5, 0.12, 30), c(0.48, 0.09, 150), c(0.4, 0.05, 260)],
    neutro: 'calido',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Literata', SERIF), texto: f('Literata', SERIF), numeros: f('Courier Prime', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 3, radioContenedor: 4, borde: 1 },
    sombra: 'suave',
    movimiento: { rapida: 160, normal: 280, curva: SALIDA },
  },
  {
    id: 'nocturna',
    nombre: 'Nocturna calma',
    descripcion: 'Oscura pero descansada, sin negro puro. Para usar muchas horas con poca luz.',
    acento: c(0.78, 0.12, 75),
    acentosAlternativos: [c(0.75, 0.09, 190), c(0.72, 0.1, 280), c(0.75, 0.12, 25)],
    neutro: 'frio',
    oscuroPorDefecto: true,
    fuentes: { titulos: f('Onest', SANS), texto: f('Atkinson Hyperlegible', SANS), numeros: f('Fira Code', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 6, radioContenedor: 8, borde: 1 },
    sombra: 'minima',
    movimiento: { rapida: 140, normal: 220, curva: SALIDA },
  },
  {
    id: 'chill',
    nombre: 'Suave / chill',
    descripcion: 'Pasteles apagados, esquinas redondas y todo tranquilo.',
    acento: c(0.62, 0.09, 165),
    acentosAlternativos: [c(0.65, 0.08, 290), c(0.7, 0.08, 40), c(0.66, 0.08, 230)],
    neutro: 'tintado',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Nunito', SANS), texto: f('Nunito', SANS), numeros: f('DM Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 12, radioContenedor: 16, borde: 1 },
    sombra: 'difusa',
    movimiento: { rapida: 180, normal: 320, curva: SALIDA },
  },
  {
    id: 'retro-mac',
    nombre: 'Retro Mac',
    descripcion: 'Las computadoras de los 90: platino, líneas negras y letras de píxel.',
    acento: c(0.45, 0.2, 265),
    acentosAlternativos: [c(0.55, 0.2, 25), c(0.5, 0.13, 150), c(0.3, 0, 0)],
    neutro: 'neutro',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Pixelify Sans', SANS), texto: f('Chivo Mono', MONO), numeros: f('Chivo Mono', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 2, radioContenedor: 0, borde: 1 },
    sombra: 'dura',
    movimiento: { rapida: 0, normal: 0, curva: SECA },
  },
  {
    id: 'industrial',
    nombre: 'Industrial',
    descripcion: 'Como un aparato bien diseñado: gris hueso, negro y naranja señal.',
    acento: c(0.68, 0.2, 45),
    acentosAlternativos: [c(0.6, 0.15, 250), c(0.85, 0.17, 100), c(0.6, 0.17, 150)],
    neutro: 'neutro',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Archivo Narrow', SANS), texto: f('Inconsolata', MONO), numeros: f('Inconsolata', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 3, radioContenedor: 4, borde: 1 },
    sombra: 'ninguna',
    movimiento: { rapida: 70, normal: 120, curva: 'linear' },
  },
  {
    id: 'lujo',
    nombre: 'Lujo',
    descripcion: 'Mucho espacio, letra fina y un dorado apagado. Elegante y lenta.',
    acento: c(0.72, 0.08, 85),
    acentosAlternativos: [c(0.45, 0.06, 20), c(0.4, 0.05, 160), c(0.6, 0.03, 260)],
    neutro: 'calido',
    oscuroPorDefecto: true,
    fuentes: { titulos: f('Bodoni Moda', SERIF), texto: f('Jost', SANS), numeros: f('Jost', SANS) },
    pesoTitulos: 500,
    forma: { radioControl: 0, radioContenedor: 0, borde: 1 },
    sombra: 'ninguna',
    movimiento: { rapida: 240, normal: 500, curva: EXPRESIVA },
  },
  {
    id: 'suiza',
    nombre: 'Suiza',
    descripcion: 'Grilla estricta, blanco, negro y rojo puro. Orden ante todo.',
    acento: c(0.58, 0.23, 28),
    acentosAlternativos: [c(0.45, 0.2, 260), c(0.3, 0, 0), c(0.62, 0.16, 150)],
    neutro: 'neutro',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Schibsted Grotesk', SANS), texto: f('Hanken Grotesk', SANS), numeros: f('Geist Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 0, radioContenedor: 0, borde: 1 },
    sombra: 'ninguna',
    movimiento: { rapida: 100, normal: 160, curva: PRODUCTIVA },
  },
  {
    id: 'organica',
    nombre: 'Orgánica',
    descripcion: 'Tierra, oliva y terracota, formas blandas. Cercana y natural.',
    acento: c(0.55, 0.12, 45),
    acentosAlternativos: [c(0.55, 0.08, 125), c(0.6, 0.06, 160), c(0.62, 0.1, 75)],
    neutro: 'calido',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Fraunces', SERIF), texto: f('Karla', SANS), numeros: f('Courier Prime', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 10, radioContenedor: 18, borde: 1 },
    sombra: 'difusa',
    movimiento: { rapida: 180, normal: 340, curva: EXPRESIVA },
  },
  {
    id: 'y2k',
    nombre: 'Y2K cromada',
    descripcion: 'Plateado, azul hielo y rosa chicle, todo en cápsulas. Muy 2000.',
    acento: c(0.7, 0.18, 355),
    acentosAlternativos: [c(0.75, 0.12, 230), c(0.8, 0.12, 190), c(0.7, 0.16, 300)],
    neutro: 'frio',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Unbounded', SANS), texto: f('Manrope', SANS), numeros: f('Azeret Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 999, radioContenedor: 22, borde: 1 },
    sombra: 'brillo',
    movimiento: { rapida: 160, normal: 300, curva: REBOTE },
  },
  {
    id: 'vidrio',
    nombre: 'Vidrio',
    descripcion: 'Superficies translúcidas sobre color. Moderna y luminosa.',
    acento: c(0.6, 0.15, 235),
    acentosAlternativos: [c(0.65, 0.15, 180), c(0.65, 0.16, 20), c(0.6, 0.12, 150)],
    neutro: 'tintado',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Plus Jakarta Sans', SANS), texto: f('Manrope', SANS), numeros: f('Geist Mono', MONO) },
    pesoTitulos: 700,
    forma: { radioControl: 10, radioContenedor: 16, borde: 1 },
    sombra: 'difusa',
    movimiento: { rapida: 150, normal: 260, curva: SALIDA },
  },
  {
    id: 'densa',
    nombre: 'Herramienta densa',
    descripcion: 'Mucha información en poco lugar, estados muy claros. Para planillas y paneles.',
    acento: c(0.55, 0.13, 250),
    acentosAlternativos: [c(0.55, 0.12, 160), c(0.6, 0.13, 45), c(0.5, 0.02, 250)],
    neutro: 'frio',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Geist', SANS), texto: f('Geist', SANS), numeros: f('Geist Mono', MONO) },
    pesoTitulos: 600,
    forma: { radioControl: 4, radioContenedor: 4, borde: 1 },
    sombra: 'minima',
    movimiento: { rapida: 80, normal: 140, curva: PRODUCTIVA },
  },
  {
    id: 'infantil',
    nombre: 'Infantil',
    descripcion: 'Colores primarios, letra redonda y gruesa, todo grande y claro.',
    acento: c(0.6, 0.2, 255),
    acentosAlternativos: [c(0.62, 0.22, 28), c(0.85, 0.17, 95), c(0.65, 0.18, 145)],
    neutro: 'calido',
    oscuroPorDefecto: false,
    fuentes: { titulos: f('Fredoka', SANS), texto: f('Baloo 2', SANS), numeros: f('Baloo 2', SANS) },
    pesoTitulos: 700,
    forma: { radioControl: 14, radioContenedor: 20, borde: 2 },
    sombra: 'dura',
    movimiento: { rapida: 160, normal: 280, curva: REBOTE },
  },
];

export function buscarPersonalidad(id: string | null | undefined): Personalidad | undefined {
  return PERSONALIDADES.find((p) => p.id === id);
}

/** Acentos para cuando se salteó la personalidad: una vuelta al círculo de colores. */
export const ACENTOS_GENERALES: ColorOklch[] = [25, 45, 75, 105, 145, 175, 200, 235, 260, 300, 340].map((h) => c(0.56, 0.15, h));
