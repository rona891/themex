/**
 * Tema "semilla": el punto de partida neutro de todo tema nuevo (y el de la propia themex hasta que se
 * diseñe el suyo en themex). A propósito NO usa nada del "estilo IA": ni Inter, ni violeta, ni radios grandes.
 */
import { FORMATO_TEMA, idDesdeNombre, type Tema, type Token } from './tema';

const c = (valor: string, oscuro?: string): Token => (oscuro ? { tipo: 'color', valor, oscuro } : { tipo: 'color', valor });
const d = (valor: string): Token => ({ tipo: 'dimension', valor });
const a = (capa: 'primitivos' | 'semanticos', nombre: string) => `{${capa}.${nombre}}`;
const p = (nombre: string) => a('primitivos', nombre);

export function crearTemaSemilla(nombre = 'Tema nuevo', ahora = new Date()): Tema {
  const iso = ahora.toISOString();
  return {
    formato: FORMATO_TEMA,
    id: idDesdeNombre(nombre),
    nombre,
    creado: iso,
    actualizado: iso,
    personalidad: null,
    primitivos: {
      // Grises cálidos (12 pasos: 1 = fondo más claro, 12 = texto más fuerte).
      'gris-1': c('oklch(98.6% 0.004 85)'),
      'gris-2': c('oklch(96.6% 0.006 85)'),
      'gris-3': c('oklch(93.6% 0.008 85)'),
      'gris-4': c('oklch(90.6% 0.010 85)'),
      'gris-5': c('oklch(87.4% 0.011 85)'),
      'gris-6': c('oklch(83.2% 0.012 85)'),
      'gris-7': c('oklch(76.8% 0.013 85)'),
      'gris-8': c('oklch(67.5% 0.014 85)'),
      'gris-9': c('oklch(56.0% 0.013 85)'),
      'gris-10': c('oklch(50.5% 0.012 85)'),
      'gris-11': c('oklch(42.0% 0.010 85)'),
      'gris-12': c('oklch(22.5% 0.008 85)'),
      'noche-1': c('oklch(17.5% 0.006 85)'),
      'noche-2': c('oklch(20.5% 0.007 85)'),
      'noche-3': c('oklch(24.5% 0.008 85)'),
      'noche-4': c('oklch(30.0% 0.009 85)'),
      'noche-11': c('oklch(77.0% 0.010 85)'),
      'noche-12': c('oklch(94.0% 0.006 85)'),
      'acento-claro': c('oklch(52% 0.15 42)'),
      'acento-oscuro': c('oklch(70% 0.14 48)'),
      'rojo': c('oklch(52% 0.17 27)'),
      'rojo-oscuro': c('oklch(70% 0.15 25)'),
      'verde': c('oklch(50% 0.11 150)'),
      'verde-oscuro': c('oklch(74% 0.13 150)'),
      'ambar': c('oklch(62% 0.13 75)'),
      'ambar-oscuro': c('oklch(80% 0.13 80)'),
      'fuente-sans': { tipo: 'fuente', valor: '"Segoe UI", "Noto Sans", system-ui, sans-serif' },
      'fuente-serif': { tipo: 'fuente', valor: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif' },
      'fuente-mono': { tipo: 'fuente', valor: '"Cascadia Mono", "JetBrains Mono", Consolas, monospace' },
    },
    semanticos: {
      fondo: c(p('gris-2'), p('noche-1')),
      superficie: c(p('gris-1'), p('noche-2')),
      'superficie-elevada': c('#ffffff', p('noche-3')),
      'superficie-hundida': c(p('gris-3'), p('noche-1')),
      borde: c(p('gris-6'), p('noche-4')),
      'borde-fuerte': c(p('gris-9'), p('noche-11')),
      texto: c(p('gris-12'), p('noche-12')),
      'texto-suave': c(p('gris-10'), p('noche-11')),
      acento: c(p('acento-claro'), p('acento-oscuro')),
      'acento-texto': c('#ffffff', p('noche-1')),
      peligro: c(p('rojo'), p('rojo-oscuro')),
      exito: c(p('verde'), p('verde-oscuro')),
      aviso: c(p('ambar'), p('ambar-oscuro')),
      foco: c(p('acento-claro'), p('acento-oscuro')),

      'fuente-texto': { tipo: 'fuente', valor: p('fuente-sans') },
      'fuente-titulos': { tipo: 'fuente', valor: p('fuente-serif') },
      'fuente-numeros': { tipo: 'fuente', valor: p('fuente-mono') },
      'texto-chico': d('13px'),
      'texto-normal': d('15px'),
      'texto-grande': d('18px'),
      'texto-titulo': d('26px'),
      'peso-normal': { tipo: 'peso', valor: '400' },
      'peso-fuerte': { tipo: 'peso', valor: '600' },

      'radio-control': d('4px'),
      'radio-contenedor': d('6px'),
      'borde-grosor': d('1px'),

      'espacio-1': d('4px'),
      'espacio-2': d('8px'),
      'espacio-3': d('12px'),
      'espacio-4': d('16px'),
      'espacio-5': d('24px'),
      'espacio-6': d('32px'),

      'sombra-1': { tipo: 'sombra', valor: '0 1px 2px oklch(20% 0.01 85 / 0.10)', oscuro: '0 1px 2px oklch(0% 0 0 / 0.45)' },
      'sombra-2': {
        tipo: 'sombra',
        valor: '0 1px 2px oklch(20% 0.01 85 / 0.08), 0 4px 12px oklch(20% 0.01 85 / 0.08)',
        oscuro: '0 1px 2px oklch(0% 0 0 / 0.5), 0 4px 12px oklch(0% 0 0 / 0.4)',
      },
      'sombra-3': {
        tipo: 'sombra',
        valor: '0 2px 4px oklch(20% 0.01 85 / 0.08), 0 16px 40px oklch(20% 0.01 85 / 0.16)',
        oscuro: '0 2px 4px oklch(0% 0 0 / 0.5), 0 16px 40px oklch(0% 0 0 / 0.55)',
      },

      'duracion-rapida': { tipo: 'duracion', valor: '120ms' },
      'duracion-normal': { tipo: 'duracion', valor: '180ms' },
      'curva-salida': { tipo: 'curva', valor: 'cubic-bezier(0.2, 0, 0, 1)' },
    },
    componentes: {},
    reglas: {
      uso: [
        'Usá siempre las variables del tema (var(--…)); nunca escribas colores, radios, sombras ni fuentes a mano.',
        'El acento va solo en la acción principal de cada pantalla.',
      ],
      prohibidos: ['Emojis como íconos.', 'Gradientes violeta o índigo.', 'Fuentes que no estén en el tema.'],
    },
  };
}
