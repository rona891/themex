import { describe, expect, it } from 'vitest';
import { aplicarPersonalidad, aplicarSombra } from '../src/compartido/aplicar';
import { aplicarMovimiento, movimientoActual, OPCIONES_CARACTER, OPCIONES_VELOCIDAD } from '../src/compartido/movimiento';
import { PERSONALIDADES } from '../src/compartido/personalidades';
import { crearTemaSemilla } from '../src/compartido/semilla';
import { validarTema } from '../src/compartido/tema';
import { aplicarCombinacion, aplicarTamanos, COMBINACIONES, familiasUsadas, primeraFamilia } from '../src/compartido/tipografia';
import { generarCssTokens } from '../src/compartido/tokens';
import { leerFuentesInstaladas } from '../src/servidor/fuentes';

const semilla = () => crearTemaSemilla('Prueba', new Date('2026-12-10T12:00:00Z'));
const instaladas = leerFuentesInstaladas(process.cwd());

describe('fuentes', () => {
  it('todas las letras de las combinaciones están instaladas y con licencia libre', async () => {
    const { fuentes } = await instaladas;
    const nombres = new Set(fuentes.map((f) => f.familia));
    for (const fam of familiasUsadas()) expect(nombres.has(fam), fam).toBe(true);
    for (const f of fuentes) expect(f.licencia, f.familia).toBe('OFL-1.1');
  });

  it('todas las letras de las personalidades están instaladas', async () => {
    const nombres = new Set((await instaladas).fuentes.map((f) => f.familia));
    for (const p of PERSONALIDADES) {
      for (const v of Object.values(p.fuentes)) expect(nombres.has(primeraFamilia(v)!), `${p.id}: ${v}`).toBe(true);
    }
  });

  it('la hoja de fuentes solo apunta a archivos locales, subconjunto latino', async () => {
    const { css } = await instaladas;
    const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThanOrEqual(43);
    for (const u of urls) expect(u).toMatch(/^\/fuentes\/(variable\/)?[a-z0-9-]+\/[a-z0-9-]+-latin-[a-z0-9-]+-normal\.woff2$/);
  });
});

describe('letra', () => {
  it('aplicar una combinación cambia las tres letras y el tema sigue siendo válido', () => {
    const c = COMBINACIONES.find((x) => x.id === 'revista')!;
    const t = aplicarCombinacion(semilla(), c);
    expect(t.primitivos['fuente-titulos']!.valor).toMatch(/^"Fraunces"/);
    expect(t.primitivos['fuente-texto']!.valor).toMatch(/^"Newsreader"/);
    expect(validarTema(t).ok).toBe(true);
    expect(generarCssTokens(t)).toContain('--p-fuente-titulos: "Fraunces"');
  });

  it('la escala de tamaños crece en orden y nunca baja de 11px', () => {
    const t = aplicarTamanos(semilla(), 12, 1.333);
    const px = (n: string) => Number.parseInt(t.semanticos[n]!.valor, 10);
    expect(px('texto-chico')).toBeGreaterThanOrEqual(11);
    expect(px('texto-chico')).toBeLessThanOrEqual(px('texto-normal'));
    expect(px('texto-normal')).toBeLessThan(px('texto-grande'));
    expect(px('texto-grande')).toBeLessThan(px('texto-titulo'));
  });

  it('la personalidad deja anotada su combinación de letras cuando coincide con una del catálogo', () => {
    const t = aplicarPersonalidad(semilla(), PERSONALIDADES.find((p) => p.id === 'editorial')!);
    expect(t.asistente.combinacion).toBe('revista');
    expect(t.asistente.sombra).toBe('ninguna');
  });
});

describe('sombras y movimiento', () => {
  it('cada estilo de sombra da un tema válido', () => {
    for (const estilo of ['ninguna', 'minima', 'suave', 'difusa', 'dura', 'brillo'] as const) {
      const t = aplicarSombra(semilla(), estilo);
      expect(validarTema(t).ok, estilo).toBe(true);
      expect(t.asistente.sombra).toBe(estilo);
      expect(() => generarCssTokens(t)).not.toThrow();
    }
  });

  it('cada combinación de velocidad y carácter da un tema válido y se reconoce al volver', () => {
    for (const v of OPCIONES_VELOCIDAD) {
      for (const c of OPCIONES_CARACTER) {
        const t = aplicarMovimiento(semilla(), v.id, c.id);
        expect(validarTema(t).ok).toBe(true);
        expect(t.semanticos['duracion-normal']!.valor).toBe(`${v.normal}ms`);
        expect(movimientoActual(t)).toEqual({ velocidad: v.id, caracter: c.id });
      }
    }
  });
});
