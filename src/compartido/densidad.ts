/** Densidad: cuánto aire hay entre las cosas y qué tan grande es el texto. */
import type { Tema, Token } from './tema';

export type Densidad = 'aireada' | 'normal' | 'densa';

const ESPACIOS: Record<Densidad, number[]> = {
  aireada: [6, 10, 16, 20, 32, 44],
  normal: [4, 8, 12, 16, 24, 32],
  densa: [2, 4, 8, 12, 16, 24],
};
const TEXTOS: Record<Densidad, [number, number, number, number]> = {
  aireada: [14, 16, 20, 30],
  normal: [13, 15, 18, 26],
  densa: [12, 13, 15, 20],
};

export function aplicarDensidad(tema: Tema, densidad: Densidad): Tema {
  const d = (n: number): Token => ({ tipo: 'dimension', valor: `${n}px` });
  const [chico, normal, grande, titulo] = TEXTOS[densidad];
  const semanticos = { ...tema.semanticos };
  ESPACIOS[densidad].forEach((n, i) => (semanticos[`espacio-${i + 1}`] = d(n)));
  semanticos['texto-chico'] = d(chico);
  semanticos['texto-normal'] = d(normal);
  semanticos['texto-grande'] = d(grande);
  semanticos['texto-titulo'] = d(titulo);
  return { ...tema, semanticos, asistente: { ...tema.asistente, contexto: { ...tema.asistente.contexto, densidad } } };
}
