import { describe, expect, it } from 'vitest';
import { crearTemaSemilla } from '../src/compartido/semilla';
import { idDesdeNombre, validarTema, type Tema } from '../src/compartido/tema';
import { ErrorDeTokens, generarCssTokens, resolver, revisarAlias } from '../src/compartido/tokens';
import { documentoVitrina } from '../src/compartido/vitrina';

const semilla = () => crearTemaSemilla('Prueba', new Date('2026-12-10T12:00:00Z'));

describe('modelo de tema', () => {
  it('la semilla es un tema válido y sin alias rotos', () => {
    const r = validarTema(semilla());
    expect(r.ok).toBe(true);
    expect(revisarAlias(semilla())).toEqual([]);
  });

  it('rechaza nombres de token inválidos con un mensaje claro', () => {
    const t = semilla();
    (t.semanticos as Record<string, unknown>)['Mal Nombre'] = { tipo: 'color', valor: '#000' };
    const r = validarTema(t);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(/Nombre de token inválido/);
  });

  it('rechaza valores que intentan cerrar la regla CSS o inyectar HTML', () => {
    for (const malo of ['red; } body { display:none', '</style><script>alert(1)</script>', 'a\nb']) {
      const t = semilla();
      t.semanticos.acento = { tipo: 'color', valor: malo };
      expect(validarTema(t).ok, malo).toBe(false);
    }
  });

  it('rechaza ids con barras o puntos (no se puede escapar de la carpeta)', () => {
    for (const id of ['../x', 'a/b', 'a.b', '', '-a']) {
      expect(validarTema({ ...semilla(), id }).ok, id).toBe(false);
    }
  });

  it('arma ids legibles desde el nombre', () => {
    expect(idDesdeNombre('Mi Tema Ñandú!!', 'ab12')).toBe('mi-tema-nandu-ab12');
    expect(idDesdeNombre('***', 'ab12')).toBe('tema-ab12');
  });
});

describe('alias y CSS', () => {
  it('resuelve alias encadenados, en claro y en oscuro', () => {
    const t = semilla();
    expect(resolver(t, 'semanticos', 'texto')).toBe(t.primitivos['gris-12']!.valor);
    expect(resolver(t, 'semanticos', 'texto', 'oscuro')).toBe(t.primitivos['gris-12']!.oscuro);
    expect(resolver(t, 'semanticos', 'fondo', 'oscuro')).toBe(t.primitivos['gris-1']!.oscuro);
  });

  it('detecta alias que no existen', () => {
    const t = semilla();
    t.semanticos.acento = { tipo: 'color', valor: '{primitivos.no-existe}' };
    expect(revisarAlias(t).join()).toMatch(/no existe/);
    expect(() => generarCssTokens(t)).toThrow(ErrorDeTokens);
  });

  it('detecta alias en círculo', () => {
    const t: Tema = semilla();
    t.semanticos.a = { tipo: 'color', valor: '{semanticos.b}' };
    t.semanticos.b = { tipo: 'color', valor: '{semanticos.a}' };
    expect(revisarAlias(t).join()).toMatch(/círculo/);
    expect(() => resolver(t, 'semanticos', 'a')).toThrow(ErrorDeTokens);
  });

  it('genera variables con alias como var() y un bloque oscuro', () => {
    const css = generarCssTokens(semilla());
    expect(css).toContain('--p-gris-12: oklch(');
    expect(css).toContain('--texto: var(--p-gris-12);');
    expect(css).toMatch(/\[data-modo="oscuro"\] \{[^}]*--p-gris-12: oklch\(/);
    expect(css).toMatch(/\[data-modo="oscuro"\] \{[^}]*--fondo: var\(--p-gris-1\);/);
    expect(css).toContain('prefers-color-scheme: dark');
    expect(css).toMatch(/:root \{\n {2}color-scheme: light;/);
    expect(css).toMatch(/\[data-modo="oscuro"\] \{\n {2}color-scheme: dark;/);
  });

  it('los tokens de componente salen con el prefijo del componente', () => {
    const t = semilla();
    t.componentes.modal = { radio: { tipo: 'dimension', valor: '20px' } };
    expect(generarCssTokens(t)).toContain('--modal-radio: 20px;');
  });

  it('el nombre del tema no puede romper el CSS ni el HTML', () => {
    const t = semilla();
    t.nombre = 'Hola */ </style><script>x</script>';
    const css = generarCssTokens(t);
    expect(css).not.toContain('</style>');
    expect(css.indexOf('*/')).toBe(css.indexOf('» · generado por themex */') + '» · generado por themex '.length);
  });
});

describe('vitrina', () => {
  it('solo usa variables del tema: ningún color escrito a mano', () => {
    const doc = documentoVitrina('');
    const estilos = [...doc.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    expect(estilos).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(estilos).not.toMatch(/\b(rgb|hsl|oklch)a?\(/i);
  });

  it('tiene cada componente de la primera tanda', () => {
    const doc = documentoVitrina('');
    for (const c of ['boton', 'campo', 'tarjeta', 'tabla', 'modal', 'aviso']) expect(doc).toContain(`data-componente="${c}"`);
  });
});
