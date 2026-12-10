/**
 * Tema "semilla": el punto de partida neutro de todo tema nuevo (y el de la propia themex hasta que se
 * diseñe el suyo en themex). A propósito NO usa nada del "estilo IA": ni Inter, ni violeta, ni radios grandes.
 * Los colores salen del motor de color (aplicarPaleta), igual que en cualquier tema.
 */
import { aplicarPaleta } from './aplicar';
import { FORMATO_TEMA, idDesdeNombre, type Tema, type Token } from './tema';

export const PALETA_SEMILLA = { acento: { l: 0.52, c: 0.15, h: 42 }, neutro: 'calido' as const };

const d = (valor: string): Token => ({ tipo: 'dimension', valor });
const p = (nombre: string) => `{primitivos.${nombre}}`;

export function crearTemaSemilla(nombre = 'Tema nuevo', ahora = new Date()): Tema {
  const iso = ahora.toISOString();
  const base: Tema = {
    formato: FORMATO_TEMA,
    id: idDesdeNombre(nombre),
    nombre,
    creado: iso,
    actualizado: iso,
    personalidad: null,
    primitivos: {
      'fuente-titulos': { tipo: 'fuente', valor: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif' },
      'fuente-texto': { tipo: 'fuente', valor: '"Segoe UI", "Noto Sans", system-ui, sans-serif' },
      'fuente-numeros': { tipo: 'fuente', valor: '"Cascadia Mono", "JetBrains Mono", Consolas, monospace' },
    },
    semanticos: {
      'fuente-titulos': { tipo: 'fuente', valor: p('fuente-titulos') },
      'fuente-texto': { tipo: 'fuente', valor: p('fuente-texto') },
      'fuente-numeros': { tipo: 'fuente', valor: p('fuente-numeros') },
      'texto-chico': d('13px'),
      'texto-normal': d('15px'),
      'texto-grande': d('18px'),
      'texto-titulo': d('26px'),
      'peso-normal': { tipo: 'peso', valor: '400' },
      'peso-fuerte': { tipo: 'peso', valor: '600' },
      'peso-titulos': { tipo: 'peso', valor: '600' },

      'radio-control': d('4px'),
      'radio-contenedor': d('6px'),
      'borde-grosor': d('1px'),

      'espacio-1': d('4px'),
      'espacio-2': d('8px'),
      'espacio-3': d('12px'),
      'espacio-4': d('16px'),
      'espacio-5': d('24px'),
      'espacio-6': d('32px'),
      'relleno-contenedor': { tipo: 'dimension', valor: '{semanticos.espacio-5}', nota: 'Espacio interno de tarjetas y ventanas' },

      'sombra-1': { tipo: 'sombra', valor: '0 1px 2px oklch(22% 0.01 42 / 0.1)', oscuro: '0 1px 2px oklch(0% 0 0 / 0.45)' },
      'sombra-2': {
        tipo: 'sombra',
        valor: '0 1px 2px oklch(22% 0.01 42 / 0.08), 0 4px 12px oklch(22% 0.01 42 / 0.08)',
        oscuro: '0 1px 2px oklch(0% 0 0 / 0.5), 0 4px 12px oklch(0% 0 0 / 0.4)',
      },
      'sombra-3': {
        tipo: 'sombra',
        valor: '0 2px 4px oklch(22% 0.01 42 / 0.08), 0 16px 40px oklch(22% 0.01 42 / 0.16)',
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
    asistente: { contexto: { uso: 'no-se', pantalla: 'ambos', densidad: 'normal' }, personalidadSalteada: false, pasosHechos: [] },
  };
  return aplicarPaleta(base, PALETA_SEMILLA);
}
