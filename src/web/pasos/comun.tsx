import type { ReactNode } from 'react';
import type { Tema } from '../../compartido/tema';

export interface PropsPaso {
  tema: Tema;
  /** Cambia el tema (pasa por el historial). `clave` agrupa cambios seguidos en un solo paso de deshacer. */
  cambiar: (tema: Tema, clave?: string) => void;
  /** Para que un paso pueda poner la vista en claro u oscuro (por ejemplo, una personalidad nocturna). */
  ponerModo: (modo: 'claro' | 'oscuro') => void;
}

/** Una pregunta con opciones de una sola respuesta, como tarjetas grandes (radio con teclado). */
export function Pregunta<T extends string>(p: {
  titulo: string;
  nombre: string;
  opciones: { valor: T; texto: string; detalle?: string }[];
  valor: T | undefined;
  alElegir: (v: T) => void;
  extra?: ReactNode;
  /** Para el lector de pantalla: en qué se mide. */
  unidad?: string;
}) {
  return (
    <fieldset className="pregunta">
      <legend>{p.titulo}</legend>
      <div className="opciones">
        {p.opciones.map((o) => (
          <label key={o.valor} className={`opcion ${p.valor === o.valor ? 'elegida' : ''}`}>
            <input type="radio" name={p.nombre} value={o.valor} checked={p.valor === o.valor} onChange={() => p.alElegir(o.valor)} />
            <span className="opcion-texto">{o.texto}</span>
            {o.detalle && <span className="opcion-detalle">{o.detalle}</span>}
          </label>
        ))}
      </div>
      {p.extra}
    </fieldset>
  );
}

/** Slider con su número al lado (para valores exactos y para usar con teclado). */
export function Deslizador(p: {
  etiqueta: string;
  valor: number;
  min?: number;
  max: number;
  alCambiar: (v: number) => void;
  /** Texto chico al lado de la etiqueta (p. ej. "Propio de tarjetas"). */
  extra?: ReactNode;
  /** Para el lector de pantalla: en qué se mide. */
  unidad?: string;
}) {
  const min = p.min ?? 0;
  const id = `d-${p.etiqueta.replace(/\W+/g, '-')}`;
  const valor = Math.max(min, Math.min(p.valor, p.max));
  return (
    <div className="deslizador">
      <div className="deslizador-cabeza">
        <label htmlFor={id}>{p.etiqueta}</label>
        {p.extra}
      </div>
      <div className="deslizador-fila">
        <input id={id} type="range" min={min} max={p.max} step={1} value={valor} onChange={(e) => p.alCambiar(Number(e.target.value))} />
        <input
          type="number"
          className="entrada numero"
          aria-label={`${p.etiqueta} (en ${p.unidad ?? 'píxeles'})`}
          min={min}
          max={p.max}
          value={valor}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) p.alCambiar(Math.max(min, Math.min(p.max, Math.round(v))));
          }}
        />
      </div>
    </div>
  );
}
