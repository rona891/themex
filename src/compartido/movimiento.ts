/**
 * Movimiento: qué tan rápido y con qué "carácter" se mueven las cosas.
 * Curvas de IBM Carbon (productiva/expresiva), confirmadas en la investigación.
 */
import type { CARACTERES, Tema, VELOCIDADES } from './tema';

export type Velocidad = (typeof VELOCIDADES)[number];
export type Caracter = (typeof CARACTERES)[number];

export const OPCIONES_VELOCIDAD: { id: Velocidad; nombre: string; detalle: string; rapida: number; normal: number }[] = [
  { id: 'instantanea', nombre: 'Sin animaciones', detalle: 'Todo aparece al instante', rapida: 0, normal: 0 },
  { id: 'rapida', nombre: 'Rápida', detalle: 'Para trabajar muchas horas', rapida: 80, normal: 140 },
  { id: 'normal', nombre: 'Normal', detalle: 'Se nota, pero no demora', rapida: 140, normal: 240 },
  { id: 'lenta', nombre: 'Lenta', detalle: 'Para lucirse; puede cansar en uso diario', rapida: 240, normal: 420 },
];

export const OPCIONES_CARACTER: { id: Caracter; nombre: string; curva: string }[] = [
  { id: 'suave', nombre: 'Suave', curva: 'cubic-bezier(0.2, 0, 0, 1)' },
  { id: 'preciso', nombre: 'Precisa', curva: 'cubic-bezier(0.2, 0, 0.38, 0.9)' },
  { id: 'expresivo', nombre: 'Expresiva', curva: 'cubic-bezier(0.4, 0.14, 0.3, 1)' },
  { id: 'rebote', nombre: 'Con rebote', curva: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { id: 'mecanico', nombre: 'Mecánica', curva: 'linear' },
  { id: 'saltos', nombre: 'A saltos', curva: 'steps(3, end)' },
];

export function aplicarMovimiento(tema: Tema, velocidad: Velocidad, caracter: Caracter): Tema {
  const v = OPCIONES_VELOCIDAD.find((o) => o.id === velocidad)!;
  const c = OPCIONES_CARACTER.find((o) => o.id === caracter)!;
  return {
    ...tema,
    semanticos: {
      ...tema.semanticos,
      'duracion-rapida': { tipo: 'duracion', valor: `${v.rapida}ms` },
      'duracion-normal': { tipo: 'duracion', valor: `${v.normal}ms` },
      'curva-salida': { tipo: 'curva', valor: c.curva },
    },
    asistente: { ...tema.asistente, movimiento: { velocidad, caracter } },
  };
}

/** Qué opción de velocidad/carácter corresponde a los valores actuales del tema (para marcarla como elegida). */
export function movimientoActual(tema: Tema): { velocidad?: Velocidad; caracter?: Caracter } {
  if (tema.asistente.movimiento) return tema.asistente.movimiento;
  const normal = tema.semanticos['duracion-normal']?.valor;
  const curva = tema.semanticos['curva-salida']?.valor;
  return {
    velocidad: OPCIONES_VELOCIDAD.find((o) => `${o.normal}ms` === normal)?.id,
    caracter: OPCIONES_CARACTER.find((o) => o.curva === curva)?.id,
  };
}
