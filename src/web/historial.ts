/**
 * Historial con deshacer y rehacer. Los cambios seguidos con la misma "clave" (por ejemplo, arrastrar un slider)
 * dentro de AGRUPAR_MS se juntan en un solo paso, para que deshacer no vaya de a un píxel.
 */
import { useCallback, useReducer } from 'react';

const AGRUPAR_MS = 600;
const MAXIMO = 200;

interface Estado<T> {
  pasado: T[];
  presente: T;
  futuro: T[];
  ultimaClave: string | null;
  ultimaVez: number;
}

type Accion<T> =
  | { tipo: 'cambiar'; valor: T; clave?: string; ahora: number }
  | { tipo: 'deshacer' }
  | { tipo: 'rehacer' }
  | { tipo: 'reiniciar'; valor: T };

export function reductorHistorial<T>(s: Estado<T>, a: Accion<T>): Estado<T> {
  switch (a.tipo) {
    case 'cambiar': {
      if (Object.is(a.valor, s.presente)) return s;
      const agrupar = a.clave != null && a.clave === s.ultimaClave && a.ahora - s.ultimaVez < AGRUPAR_MS;
      const pasado = agrupar ? s.pasado : [...s.pasado, s.presente].slice(-MAXIMO);
      return { pasado, presente: a.valor, futuro: [], ultimaClave: a.clave ?? null, ultimaVez: a.ahora };
    }
    case 'deshacer': {
      const anterior = s.pasado.at(-1);
      if (anterior === undefined) return s;
      return { pasado: s.pasado.slice(0, -1), presente: anterior, futuro: [s.presente, ...s.futuro], ultimaClave: null, ultimaVez: 0 };
    }
    case 'rehacer': {
      const [siguiente, ...resto] = s.futuro;
      if (siguiente === undefined) return s;
      return { pasado: [...s.pasado, s.presente], presente: siguiente, futuro: resto, ultimaClave: null, ultimaVez: 0 };
    }
    case 'reiniciar':
      return { pasado: [], presente: a.valor, futuro: [], ultimaClave: null, ultimaVez: 0 };
  }
}

export function inicialHistorial<T>(valor: T): Estado<T> {
  return { pasado: [], presente: valor, futuro: [], ultimaClave: null, ultimaVez: 0 };
}

export function useHistorial<T>(inicial: T) {
  const [s, despachar] = useReducer(reductorHistorial<T>, inicial, inicialHistorial);
  return {
    valor: s.presente,
    puedeDeshacer: s.pasado.length > 0,
    puedeRehacer: s.futuro.length > 0,
    cambiar: useCallback((valor: T, clave?: string) => despachar({ tipo: 'cambiar', valor, clave, ahora: Date.now() }), []),
    deshacer: useCallback(() => despachar({ tipo: 'deshacer' }), []),
    rehacer: useCallback(() => despachar({ tipo: 'rehacer' }), []),
    reiniciar: useCallback((valor: T) => despachar({ tipo: 'reiniciar', valor }), []),
  };
}
