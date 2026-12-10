import { aplicarSombra, sombras } from '../../compartido/aplicar';
import type { EstiloSombra } from '../../compartido/personalidades';
import type { PropsPaso } from './comun';

const OPCIONES: { id: EstiloSombra; nombre: string; detalle: string }[] = [
  { id: 'ninguna', nombre: 'Sin sombras', detalle: 'Todo plano; se separa con bordes' },
  { id: 'minima', nombre: 'Apenas', detalle: 'Casi no se nota; solo en menús y ventanas' },
  { id: 'suave', nombre: 'Suaves', detalle: 'Las cosas se apoyan sobre el fondo' },
  { id: 'difusa', nombre: 'Flotantes', detalle: 'Sombras largas y difusas' },
  { id: 'dura', nombre: 'Duras', detalle: 'Sombra sólida corrida, sin desenfoque' },
  { id: 'brillo', nombre: 'Brillo', detalle: 'Un resplandor del color principal' },
];

export function PasoProfundidad({ tema, cambiar }: PropsPaso) {
  const acento = tema.asistente.paleta?.acento ?? { l: 0.52, c: 0.15, h: 42 };
  const actual = tema.asistente.sombra;
  return (
    <div className="paso">
      <div className="grilla-sombras" role="group" aria-label="Estilo de sombra">
        {OPCIONES.map((o) => {
          const [, s2] = sombras(o.id, acento);
          return (
            <button key={o.id} className={`opcion-sombra ${actual === o.id ? 'elegida' : ''}`} aria-pressed={actual === o.id} onClick={() => cambiar(aplicarSombra(tema, o.id))}>
              <span className="sombra-escenario" aria-hidden="true">
                <span className="sombra-muestra" style={{ boxShadow: s2.valor }} />
              </span>
              <span className="opcion-texto">{o.nombre}</span>
              <span className="opcion-detalle">{o.detalle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
