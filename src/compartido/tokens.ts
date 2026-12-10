/**
 * Del tema al CSS. Esta es la "única fuente de verdad": la vitrina de la app y el export usan exactamente este CSS.
 */
import { ALIAS, NOMBRE_TOKEN, type Tema, type Token } from './tema';

export type Capa = 'primitivos' | 'semanticos';

export class ErrorDeTokens extends Error {}

/** Nombre de la variable CSS de cada token. */
export function variableCss(capa: Capa | 'componentes', nombre: string, componente?: string): string {
  if (capa === 'primitivos') return `--p-${nombre}`;
  if (capa === 'semanticos') return `--${nombre}`;
  return `--${componente}-${nombre}`;
}

function buscar(tema: Tema, capa: Capa, nombre: string): Token | undefined {
  return Object.hasOwn(tema[capa], nombre) ? tema[capa][nombre] : undefined;
}

/**
 * Revisa que todos los alias apunten a algo que existe y que no haya ciclos (a → b → a).
 * Devuelve la lista de problemas (vacía si está todo bien).
 */
export function revisarAlias(tema: Tema): string[] {
  const problemas: string[] = [];

  const seguir = (origen: string, valor: string, modo: 'valor' | 'oscuro') => {
    const vistos = new Set<string>([origen]);
    let actual = valor;
    for (;;) {
      const m = ALIAS.exec(actual);
      if (!m) return;
      const [, capa, nombre] = m as unknown as [string, Capa, string];
      const clave = `${capa}.${nombre}`;
      if (vistos.has(clave)) {
        problemas.push(`${origen}: el alias da vueltas en círculo (${[...vistos, clave].join(' → ')})`);
        return;
      }
      vistos.add(clave);
      const destino = buscar(tema, capa, nombre);
      if (!destino) {
        problemas.push(`${origen}: apunta a ${clave}, que no existe`);
        return;
      }
      actual = modo === 'oscuro' ? (destino.oscuro ?? destino.valor) : destino.valor;
    }
  };

  for (const capa of ['primitivos', 'semanticos'] as const) {
    for (const [nombre, t] of Object.entries(tema[capa])) {
      seguir(`${capa}.${nombre}`, t.valor, 'valor');
      if (t.oscuro) seguir(`${capa}.${nombre} (oscuro)`, t.oscuro, 'oscuro');
    }
  }
  for (const [comp, tokens] of Object.entries(tema.componentes)) {
    for (const [nombre, t] of Object.entries(tokens)) {
      seguir(`componentes.${comp}.${nombre}`, t.valor, 'valor');
      if (t.oscuro) seguir(`componentes.${comp}.${nombre} (oscuro)`, t.oscuro, 'oscuro');
    }
  }
  return problemas;
}

/** Valor final de un token, siguiendo los alias (para mostrarlo, medir contraste, etc.). */
export function resolver(tema: Tema, capa: Capa, nombre: string, modo: 'claro' | 'oscuro' = 'claro'): string {
  const vistos = new Set<string>();
  let token = buscar(tema, capa, nombre);
  let clave = `${capa}.${nombre}`;
  for (;;) {
    if (!token) throw new ErrorDeTokens(`No existe ${clave}`);
    if (vistos.has(clave)) throw new ErrorDeTokens(`Alias en círculo en ${clave}`);
    vistos.add(clave);
    const valor = modo === 'oscuro' ? (token.oscuro ?? token.valor) : token.valor;
    const m = ALIAS.exec(valor);
    if (!m) return valor;
    const [, c, n] = m as unknown as [string, Capa, string];
    clave = `${c}.${n}`;
    token = buscar(tema, c, n);
  }
}

/**
 * Todos los semánticos ya resueltos, como variables CSS ({ '--acento': 'oklch(…)' }). Sirve para pintar una muestra
 * chica de un tema (por ejemplo, la tarjeta de una personalidad) poniendo las variables en el `style` de un elemento.
 */
export function variablesResueltas(tema: Tema, modo: 'claro' | 'oscuro'): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const nombre of Object.keys(tema.semanticos)) {
    try {
      vars[variableCss('semanticos', nombre)] = resolver(tema, 'semanticos', nombre, modo);
    } catch {
      // alias roto: se saltea (revisarAlias lo informa aparte)
    }
  }
  return vars;
}

/** Convierte un valor (literal o alias) en lo que va en el CSS. */
function aCss(valor: string): string {
  const m = ALIAS.exec(valor);
  if (!m) return valor;
  return `var(${variableCss(m[1] as Capa, m[2]!)})`;
}

/**
 * CSS de variables del tema:
 *   :root { …claro… }
 *   [data-modo="oscuro"] { …solo lo que cambia… }
 *   @media (prefers-color-scheme: dark) { :root:not([data-modo="claro"]) { …lo mismo… } }
 * Lanza ErrorDeTokens si hay alias rotos o en círculo.
 */
export function generarCssTokens(tema: Tema): string {
  const problemas = revisarAlias(tema);
  if (problemas.length) throw new ErrorDeTokens(problemas.join('\n'));

  const claro: string[] = [];
  const oscuro: string[] = [];
  const agregar = (variable: string, t: Token) => {
    claro.push(`  ${variable}: ${aCss(t.valor)};`);
    if (t.oscuro) oscuro.push(`  ${variable}: ${aCss(t.oscuro)};`);
  };

  // Ningún nombre raro llega al CSS, aunque el tema todavía no haya pasado por la validación del guardado.
  const revisarNombre = (n: string) => {
    if (!NOMBRE_TOKEN.test(n)) throw new ErrorDeTokens(`Nombre de token inválido: ${n.slice(0, 40)}`);
  };
  for (const capa of [tema.primitivos, tema.semanticos]) Object.keys(capa).forEach(revisarNombre);
  for (const [c, tokens] of Object.entries(tema.componentes)) [c, ...Object.keys(tokens)].forEach(revisarNombre);
  for (const [n, t] of Object.entries(tema.primitivos)) agregar(variableCss('primitivos', n), t);
  for (const [n, t] of Object.entries(tema.semanticos)) agregar(variableCss('semanticos', n), t);
  for (const [comp, tokens] of Object.entries(tema.componentes)) {
    for (const [n, t] of Object.entries(tokens)) agregar(variableCss('componentes', n, comp), t);
  }

  // color-scheme: así los controles nativos (radios, deslizadores, barras de scroll) se pintan del modo correcto.
  let css = `/* Tema «${tema.nombre.replace(/\*\/|[<>]/g, ' ')}» · generado por themex */\n:root {\n  color-scheme: light;\n${claro.join('\n')}\n}\n`;
  if (oscuro.length) {
    const bloque = ['  color-scheme: dark;', ...oscuro].join('\n');
    css += `\n[data-modo="oscuro"] {\n${bloque}\n}\n`;
    css += `\n@media (prefers-color-scheme: dark) {\n  :root:not([data-modo="claro"]) {\n${bloque.replace(/^/gm, '  ')}\n  }\n}\n`;
  }
  return css;
}
