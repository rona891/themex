/**
 * Modelo de un tema de themex. Es la ÚNICA definición: la usan la interfaz, el servidor, el export y los tests.
 *
 * Un tema tiene 4 partes:
 *  1. primitivos   valores crudos (escalas de color, familias, tamaños…)            → CSS `--p-<nombre>`
 *  2. semanticos   el "para qué" (fondo, texto, acento, radio-control…)              → CSS `--<nombre>`
 *  3. componentes  ajustes propios de un componente (modal.radio…)                   → CSS `--<componente>-<nombre>`
 *  4. reglas       reglas de uso y prohibidos, en texto, para la IA del usuario
 *
 * Un valor puede ser literal (`#1f1c17`, `8px`) o un ALIAS a otro token: `{primitivos.tinta-900}`,
 * `{semanticos.radio-control}`. Los alias se exportan como `var(--…)`, así un cambio se propaga solo.
 * `oscuro` es el valor opcional para el modo oscuro.
 */
import { z } from 'zod';

export const FORMATO_TEMA = 1;

export const NOMBRE_TOKEN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const ID_TEMA = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
export const ALIAS = /^\{(primitivos|semanticos)\.([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\}$/;

export const TIPOS_TOKEN = ['color', 'dimension', 'fuente', 'peso', 'sombra', 'duracion', 'curva', 'numero', 'otro'] as const;
export type TipoToken = (typeof TIPOS_TOKEN)[number];

/**
 * Un valor literal no puede cerrar la regla CSS ni abrir otra: se rechazan `;`, `{`, `}`, `<` y saltos de línea.
 * (Los alias se validan aparte.)
 */
const valorSeguro = z
  .string()
  .min(1, 'El valor está vacío')
  .max(500, 'El valor es demasiado largo')
  .refine((v) => ALIAS.test(v) || !/[;{}<>\n\r]/.test(v), 'El valor tiene caracteres no permitidos');

export const esquemaToken = z.object({
  tipo: z.enum(TIPOS_TOKEN),
  valor: valorSeguro,
  oscuro: valorSeguro.optional(),
  nota: z.string().max(500).optional(),
});
export type Token = z.infer<typeof esquemaToken>;

const mapaTokens = z.record(z.string().regex(NOMBRE_TOKEN, 'Nombre de token inválido'), esquemaToken);

export const esquemaColorOklch = z.object({
  l: z.number().min(0).max(1),
  c: z.number().min(0).max(0.5),
  h: z.number().min(0).max(360),
});

export const USOS = ['trabajo', 'presentar', 'ambos', 'no-se'] as const;
export const PANTALLAS = ['pc', 'celular', 'ambos'] as const;
export const DENSIDADES = ['aireada', 'normal', 'densa'] as const;
export const NEUTROS = ['frio', 'neutro', 'calido', 'tintado'] as const;
export const PASOS = ['contexto', 'personalidad', 'paleta', 'tipografia', 'forma', 'profundidad', 'movimiento'] as const;
export const ESTILOS_SOMBRA = ['ninguna', 'minima', 'suave', 'difusa', 'dura', 'brillo'] as const;
export const VELOCIDADES = ['instantanea', 'rapida', 'normal', 'lenta'] as const;
export const CARACTERES = ['suave', 'preciso', 'expresivo', 'rebote', 'mecanico', 'saltos'] as const;
export type Paso = (typeof PASOS)[number];

/** Lo que el asistente necesita recordar para poder volver a un paso y regenerar (no va al CSS). */
export const esquemaAsistente = z.object({
  contexto: z
    .object({
      uso: z.enum(USOS).optional(),
      pantalla: z.enum(PANTALLAS).optional(),
      densidad: z.enum(DENSIDADES).optional(),
      colorMarca: esquemaColorOklch.optional(),
    })
    .default({}),
  paleta: z.object({ acento: esquemaColorOklch, neutro: z.enum(NEUTROS) }).optional(),
  combinacion: z.string().max(40).optional(),
  escala: z.object({ base: z.number().min(10).max(24), razon: z.number().min(1).max(2) }).optional(),
  sombra: z.enum(ESTILOS_SOMBRA).optional(),
  movimiento: z.object({ velocidad: z.enum(VELOCIDADES), caracter: z.enum(CARACTERES) }).optional(),
  personalidadSalteada: z.boolean().default(false),
  pasosHechos: z.array(z.enum(PASOS)).default([]),
});
export type DatosAsistente = z.infer<typeof esquemaAsistente>;

export const esquemaTema = z.object({
  formato: z.literal(FORMATO_TEMA),
  id: z.string().regex(ID_TEMA, 'Id de tema inválido'),
  nombre: z.string().trim().min(1, 'El tema necesita un nombre').max(80),
  creado: z.iso.datetime(),
  actualizado: z.iso.datetime(),
  personalidad: z.string().max(60).nullable(),
  primitivos: mapaTokens,
  semanticos: mapaTokens,
  componentes: z.record(z.string().regex(NOMBRE_TOKEN, 'Nombre de componente inválido'), mapaTokens),
  reglas: z.object({
    uso: z.array(z.string().trim().min(1).max(500)).max(200),
    prohibidos: z.array(z.string().trim().min(1).max(500)).max(200),
  }),
  // Opcional: los temas guardados antes de la etapa 1 no lo tienen y tienen que seguir cargando.
  asistente: esquemaAsistente.default({ contexto: {}, personalidadSalteada: false, pasosHechos: [] }),
});
export type Tema = z.infer<typeof esquemaTema>;

/** Valida algo que viene de afuera (disco, red, IA). Devuelve el tema o los errores en castellano. */
export function validarTema(datos: unknown): { ok: true; tema: Tema } | { ok: false; errores: string[] } {
  const r = esquemaTema.safeParse(datos);
  if (r.success) return { ok: true, tema: r.data };
  return {
    ok: false,
    errores: r.error.issues.map((i) => {
      const donde = i.path.join('.') || '(tema)';
      if (i.code === 'invalid_key') return `${donde}: Nombre de token inválido (solo minúsculas, números y guiones)`;
      return `${donde}: ${i.message}`;
    }),
  };
}

/** Arma un id legible y único a partir del nombre: "Mi tema serio" → "mi-tema-serio-k3f9". */
export function idDesdeNombre(nombre: string, sufijo = Math.random().toString(36).slice(2, 6)): string {
  const base = nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
  return `${base || 'tema'}-${sufijo}`;
}
