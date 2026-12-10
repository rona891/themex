/**
 * Funciones puras que aplican una decisión del asistente a un tema y devuelven un tema NUEVO
 * (nunca modifican el que reciben: así el historial y el deshacer funcionan).
 */
import { aCss, contraste, generarEscala, mejorTextoSobre, type ColorOklch } from './color';
import type { EstiloSombra, Personalidad } from './personalidades';
import type { Tema, Token } from './tema';
import { COMBINACIONES, familiaCss } from './tipografia';

export type Neutro = 'frio' | 'neutro' | 'calido' | 'tintado';

/** Tono y croma del gris según su "temperatura". El tintado toma el tono del acento. */
export function colorNeutro(neutro: Neutro, acento: ColorOklch): ColorOklch {
  switch (neutro) {
    case 'frio':
      return { l: 0.56, c: 0.014, h: 250 };
    case 'neutro':
      return { l: 0.56, c: 0, h: 0 };
    case 'calido':
      return { l: 0.56, c: 0.014, h: 75 };
    case 'tintado':
      return { l: 0.56, c: Math.min(0.025, acento.c * 0.18), h: acento.h };
  }
}

const ESTADOS = {
  rojo: { l: 0.55, c: 0.19, h: 27 },
  verde: { l: 0.55, c: 0.14, h: 150 },
  ambar: { l: 0.72, c: 0.15, h: 75 },
} as const;

const color = (valor: string, oscuro?: string): Token => (oscuro ? { tipo: 'color', valor, oscuro } : { tipo: 'color', valor });
const p = (nombre: string) => `{primitivos.${nombre}}`;

/**
 * Regenera todos los colores del tema (escalas de 12 pasos + estados + semánticos de color) a partir del acento
 * y la temperatura del gris. Los tokens que no son de color no se tocan.
 */
/**
 * Mueve la luminosidad del color lo mínimo necesario para que algún texto (claro u oscuro) se lea encima con 4.5:1.
 * Prueba oscurecer (para texto claro) y aclarar (para texto oscuro) y se queda con el cambio más chico.
 */
export function ajustarParaTexto(base: ColorOklch, textoClaro: string, textoOscuro: string, minimo = 4.5): ColorOklch {
  const lee = (l: number, texto: string) => contraste(texto, aCss({ ...base, l })) >= minimo;
  if (lee(base.l, textoClaro) || lee(base.l, textoOscuro)) return base;
  for (let paso = 0.005; paso <= 0.5; paso += 0.005) {
    if (base.l - paso > 0.2 && lee(base.l - paso, textoClaro)) return { ...base, l: base.l - paso };
    if (base.l + paso < 0.97 && lee(base.l + paso, textoOscuro)) return { ...base, l: base.l + paso };
  }
  return base;
}

export function aplicarPaleta(tema: Tema, paleta: { acento: ColorOklch; neutro: Neutro }): Tema {
  const gris = generarEscala(colorNeutro(paleta.neutro, paleta.acento));
  const blanco = 'oklch(100% 0 0)';
  // El sólido del acento (paso 9) se ajusta por modo si ningún texto se lee encima.
  const baseClaro = ajustarParaTexto(paleta.acento, blanco, gris.claro[11]!);
  const baseOscuro = ajustarParaTexto({ ...paleta.acento, l: Math.max(paleta.acento.l, 0.55) }, blanco, gris.oscuro[0]!);
  const acento = { claro: generarEscala(baseClaro).claro, oscuro: generarEscala(baseOscuro).oscuro };

  // Los primitivos de color se reemplazan enteros (los demás, como las fuentes, se conservan).
  const primitivos: Tema['primitivos'] = Object.fromEntries(Object.entries(tema.primitivos).filter(([, t]) => t.tipo !== 'color'));
  for (let i = 0; i < 12; i++) {
    primitivos[`gris-${i + 1}`] = color(gris.claro[i]!, gris.oscuro[i]);
    primitivos[`acento-${i + 1}`] = color(acento.claro[i]!, acento.oscuro[i]);
  }
  for (const [nombre, base] of Object.entries(ESTADOS)) {
    const e = generarEscala(base);
    for (const paso of [3, 9, 11]) primitivos[`${nombre}-${paso}`] = color(e.claro[paso - 1]!, e.oscuro[paso - 1]);
  }
  primitivos.blanco = color('oklch(100% 0 0)');

  // Texto sobre el acento: blanco o el texto fuerte, el que mejor se lea (en cada modo).
  const textoAcentoClaro = mejorTextoSobre(acento.claro[8]!, ['oklch(100% 0 0)', gris.claro[11]!]);
  const textoAcentoOscuro = mejorTextoSobre(acento.oscuro[8]!, ['oklch(100% 0 0)', gris.oscuro[0]!]);

  const semanticosColor: Record<string, Token> = {
    fondo: color(p('gris-2'), p('gris-1')),
    superficie: color(p('gris-1'), p('gris-2')),
    'superficie-elevada': color(p('blanco'), p('gris-3')),
    'superficie-hundida': color(p('gris-3'), p('gris-1')),
    borde: color(p('gris-6')),
    'borde-fuerte': color(p('gris-9')),
    texto: color(p('gris-12')),
    'texto-suave': color(p('gris-11')),
    acento: color(p('acento-9')),
    'acento-hover': color(p('acento-10')),
    'acento-suave': color(p('acento-3')),
    'acento-texto': color(textoAcentoClaro, textoAcentoOscuro),
    'acento-en-texto': color(p('acento-11')),
    foco: color(p('acento-8')),
    peligro: color(p('rojo-11')),
    'peligro-suave': color(p('rojo-3')),
    exito: color(p('verde-11')),
    'exito-suave': color(p('verde-3')),
    aviso: color(p('ambar-11')),
    'aviso-suave': color(p('ambar-3')),
  };
  const semanticos = { ...Object.fromEntries(Object.entries(tema.semanticos).filter(([, t]) => t.tipo !== 'color')), ...semanticosColor };

  return {
    ...tema,
    primitivos,
    semanticos,
    asistente: { ...tema.asistente, paleta: { acento: paleta.acento, neutro: paleta.neutro } },
  };
}

/** Sombras de 3 niveles según el estilo. El color de la sombra se tiñe con el gris del tema. */
export function sombras(estilo: EstiloSombra, acento: ColorOklch): [Token, Token, Token] {
  const s = (valor: string, oscuro?: string): Token => (oscuro ? { tipo: 'sombra', valor, oscuro } : { tipo: 'sombra', valor });
  const tinta = (a: number) => `oklch(22% 0.01 ${acento.h} / ${a})`;
  const negro = (a: number) => `oklch(0% 0 0 / ${a})`;
  const brillo = (a: number) => aCss({ ...acento, l: Math.max(acento.l, 0.65) }).replace(')', ` / ${a})`);
  switch (estilo) {
    case 'ninguna':
      return [s('none'), s('none'), s('none')];
    case 'minima':
      return [
        s(`0 1px 1px ${tinta(0.06)}`, `0 1px 1px ${negro(0.4)}`),
        s(`0 1px 2px ${tinta(0.08)}, 0 3px 8px ${tinta(0.06)}`, `0 1px 2px ${negro(0.5)}, 0 3px 8px ${negro(0.35)}`),
        s(`0 2px 4px ${tinta(0.08)}, 0 12px 28px ${tinta(0.12)}`, `0 2px 4px ${negro(0.5)}, 0 12px 28px ${negro(0.5)}`),
      ];
    case 'suave':
      return [
        s(`0 1px 2px ${tinta(0.1)}`, `0 1px 2px ${negro(0.45)}`),
        s(`0 1px 2px ${tinta(0.08)}, 0 4px 12px ${tinta(0.08)}`, `0 1px 2px ${negro(0.5)}, 0 4px 12px ${negro(0.4)}`),
        s(`0 2px 4px ${tinta(0.08)}, 0 16px 40px ${tinta(0.16)}`, `0 2px 4px ${negro(0.5)}, 0 16px 40px ${negro(0.55)}`),
      ];
    case 'difusa':
      return [
        s(`0 4px 14px ${tinta(0.07)}`, `0 4px 14px ${negro(0.4)}`),
        s(`0 10px 30px ${tinta(0.1)}`, `0 10px 30px ${negro(0.45)}`),
        s(`0 24px 60px ${tinta(0.16)}`, `0 24px 60px ${negro(0.55)}`),
      ];
    case 'dura':
      return [
        s(`2px 2px 0 ${tinta(0.9)}`, `2px 2px 0 ${negro(0.9)}`),
        s(`4px 4px 0 ${tinta(0.9)}`, `4px 4px 0 ${negro(0.9)}`),
        s(`6px 6px 0 ${tinta(0.9)}`, `6px 6px 0 ${negro(0.9)}`),
      ];
    case 'brillo':
      return [s(`0 0 6px ${brillo(0.25)}`), s(`0 0 14px ${brillo(0.35)}`), s(`0 0 32px ${brillo(0.45)}`)];
  }
}

/** Cambia el estilo de las sombras (los 3 niveles). Toma el tono del acento del tema. */
export function aplicarSombra(tema: Tema, estilo: EstiloSombra): Tema {
  const acento = tema.asistente.paleta?.acento ?? { l: 0.52, c: 0.15, h: 42 };
  const [s1, s2, s3] = sombras(estilo, acento);
  return {
    ...tema,
    semanticos: { ...tema.semanticos, 'sombra-1': s1, 'sombra-2': s2, 'sombra-3': s3 },
    asistente: { ...tema.asistente, sombra: estilo },
  };
}

/** Aplica una personalidad completa: paleta + letra + forma + sombra + movimiento. */
export function aplicarPersonalidad(tema: Tema, per: Personalidad): Tema {
  const conPaleta = aplicarPaleta(tema, { acento: per.acento, neutro: per.neutro });
  const d = (n: number): Token => ({ tipo: 'dimension', valor: `${n}px` });
  const [s1, s2, s3] = sombras(per.sombra, per.acento);
  return {
    ...conPaleta,
    personalidad: per.id,
    primitivos: {
      ...conPaleta.primitivos,
      'fuente-titulos': { tipo: 'fuente', valor: per.fuentes.titulos },
      'fuente-texto': { tipo: 'fuente', valor: per.fuentes.texto },
      'fuente-numeros': { tipo: 'fuente', valor: per.fuentes.numeros },
    },
    semanticos: {
      ...conPaleta.semanticos,
      'fuente-titulos': { tipo: 'fuente', valor: p('fuente-titulos') },
      'fuente-texto': { tipo: 'fuente', valor: p('fuente-texto') },
      'fuente-numeros': { tipo: 'fuente', valor: p('fuente-numeros') },
      'peso-titulos': { tipo: 'peso', valor: String(per.pesoTitulos) },
      'radio-control': d(per.forma.radioControl),
      'radio-contenedor': d(per.forma.radioContenedor),
      'borde-grosor': d(per.forma.borde),
      'sombra-1': s1,
      'sombra-2': s2,
      'sombra-3': s3,
      'duracion-rapida': { tipo: 'duracion', valor: `${per.movimiento.rapida}ms` },
      'duracion-normal': { tipo: 'duracion', valor: `${per.movimiento.normal}ms` },
      'curva-salida': { tipo: 'curva', valor: per.movimiento.curva },
    },
    asistente: {
      ...conPaleta.asistente,
      personalidadSalteada: false,
      sombra: per.sombra,
      combinacion: COMBINACIONES.find((c) => familiaCss(c.titulos) === per.fuentes.titulos && familiaCss(c.texto) === per.fuentes.texto)?.id,
      movimiento: undefined,
    },
  };
}

export interface ChequeoContraste {
  que: string;
  minimo: number;
  claro: number;
  oscuro: number;
}

/** Los pares de colores que tienen que leerse bien, medidos en los dos modos (WCAG 2). */
export function chequearContrastes(resolver: (nombre: string, modo: 'claro' | 'oscuro') => string): ChequeoContraste[] {
  const par = (que: string, texto: string, fondo: string, minimo: number): ChequeoContraste => ({
    que,
    minimo,
    claro: contraste(resolver(texto, 'claro'), resolver(fondo, 'claro')),
    oscuro: contraste(resolver(texto, 'oscuro'), resolver(fondo, 'oscuro')),
  });
  return [
    par('Texto sobre el fondo', 'texto', 'fondo', 4.5),
    par('Texto suave sobre el fondo', 'texto-suave', 'fondo', 4.5),
    par('Texto del botón principal', 'acento-texto', 'acento', 4.5),
    par('Botón principal sobre el fondo', 'acento', 'fondo', 3),
    par('Bordes de los campos', 'borde-fuerte', 'superficie-elevada', 3),
    par('Mensajes de error', 'peligro', 'superficie', 4.5),
  ];
}
