import { describe, expect, it } from 'vitest';
import { aplicarPaleta, aplicarPersonalidad, chequearContrastes } from '../src/compartido/aplicar';
import { contraste, generarEscala, leerColor } from '../src/compartido/color';
import { ACENTOS_GENERALES, PERSONALIDADES } from '../src/compartido/personalidades';
import { crearTemaSemilla } from '../src/compartido/semilla';
import { validarTema } from '../src/compartido/tema';
import { generarCssTokens, resolver, revisarAlias } from '../src/compartido/tokens';

const semilla = () => crearTemaSemilla('Prueba', new Date('2026-12-10T12:00:00Z'));
const chequeos = (t: ReturnType<typeof semilla>) => chequearContrastes((n, modo) => resolver(t, 'semanticos', n, modo));

/** Los textos SIEMPRE tienen que leerse (los bordes y el botón sobre el fondo se avisan, pero pueden fallar a propósito). */
const IMPRESCINDIBLES = ['Texto sobre el fondo', 'Texto suave sobre el fondo', 'Texto del botón principal', 'Mensajes de error'];

describe('escalas de color', () => {
  it('genera 12 pasos en claro y en oscuro, que se aclaran/oscurecen en orden', () => {
    const e = generarEscala({ l: 0.52, c: 0.15, h: 42 });
    expect(e.claro).toHaveLength(12);
    expect(e.oscuro).toHaveLength(12);
    const lum = (css: string) => leerColor(css)!.l;
    for (let i = 1; i < 8; i++) {
      expect(lum(e.claro[i]!)).toBeLessThan(lum(e.claro[i - 1]!));
      expect(lum(e.oscuro[i]!)).toBeGreaterThan(lum(e.oscuro[i - 1]!));
    }
  });

  it('todo color generado entra en la pantalla (sRGB) aunque se pida un croma imposible', () => {
    const e = generarEscala({ l: 0.6, c: 0.5, h: 145 });
    for (const css of [...e.claro, ...e.oscuro]) expect(leerColor(css)!.c).toBeLessThanOrEqual(0.4);
  });

  it('mide contraste WCAG como corresponde', () => {
    expect(contraste('#000', '#fff')).toBeCloseTo(21, 0);
    expect(contraste('#777', '#777')).toBeCloseTo(1, 5);
  });
});

describe('personalidades', () => {
  it('son 18 y con ids únicos', () => {
    expect(PERSONALIDADES).toHaveLength(18);
    expect(new Set(PERSONALIDADES.map((p) => p.id)).size).toBe(18);
  });

  for (const per of PERSONALIDADES) {
    it(`«${per.nombre}» da un tema válido y legible en claro y oscuro`, () => {
      const t = aplicarPersonalidad(semilla(), per);
      expect(validarTema(t).ok).toBe(true);
      expect(revisarAlias(t)).toEqual([]);
      expect(() => generarCssTokens(t)).not.toThrow();
      expect(t.personalidad).toBe(per.id);
      for (const ch of chequeos(t).filter((c) => IMPRESCINDIBLES.includes(c.que))) {
        expect(ch.claro, `${ch.que} (claro)`).toBeGreaterThanOrEqual(ch.minimo);
        expect(ch.oscuro, `${ch.que} (oscuro)`).toBeGreaterThanOrEqual(ch.minimo);
      }
    });
  }

  it('ninguna usa el combo del estilo IA (Inter o radio de contenedor 16 con sombra suave y acento violeta)', () => {
    for (const p of PERSONALIDADES) {
      expect(p.fuentes.texto).not.toMatch(/\bInter\b/);
      const violeta = p.acento.h > 265 && p.acento.h < 300;
      expect(violeta && p.sombra === 'suave' && p.forma.radioContenedor >= 16, p.id).toBe(false);
    }
  });
});

describe('paleta', () => {
  it('cualquier acento del círculo da textos legibles', () => {
    for (const acento of ACENTOS_GENERALES) {
      for (const neutro of ['frio', 'neutro', 'calido', 'tintado'] as const) {
        const t = aplicarPaleta(semilla(), { acento, neutro });
        for (const ch of chequeos(t).filter((c) => IMPRESCINDIBLES.includes(c.que))) {
          expect(Math.min(ch.claro, ch.oscuro), `${ch.que} h=${acento.h} ${neutro}`).toBeGreaterThanOrEqual(ch.minimo);
        }
      }
    }
  });

  it('cambiar la paleta no toca lo que no es color (fuentes, radios)', () => {
    const t = semilla();
    t.semanticos['radio-control'] = { tipo: 'dimension', valor: '9px' };
    const t2 = aplicarPaleta(t, { acento: { l: 0.6, c: 0.1, h: 200 }, neutro: 'frio' });
    expect(t2.semanticos['radio-control']!.valor).toBe('9px');
    expect(t2.primitivos['fuente-texto']).toEqual(t.primitivos['fuente-texto']);
    expect(t2.asistente.paleta?.neutro).toBe('frio');
  });

  it('no modifica el tema que recibe (lo necesita el deshacer)', () => {
    const t = semilla();
    const copia = structuredClone(t);
    aplicarPersonalidad(t, PERSONALIDADES[3]!);
    expect(t).toEqual(copia);
  });

  it('un tema guardado antes de la etapa 1 (sin "asistente") sigue cargando', () => {
    const { asistente: _, ...viejo } = semilla();
    const r = validarTema(viejo);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.tema.asistente.pasosHechos).toEqual([]);
  });
});
