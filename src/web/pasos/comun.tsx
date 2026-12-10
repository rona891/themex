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
