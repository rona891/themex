import {
  AJUSTABLES,
  aplicarAjuste,
  buscarAjustable,
  numeroActual,
  quitarPropio,
  RANGOS,
  RANGOS_SOMBRA,
  sombraActual,
  valorActual,
  type Alcance,
  type PartesSombra,
  type Propiedad,
} from '../compartido/manijas';
import type { Tema } from '../compartido/tema';
import { Deslizador } from './pasos/comun';

interface Props {
  tema: Tema;
  cambiar: (t: Tema, clave?: string) => void;
  elegido: string | null;
  alcance: Alcance;
  ponerAlcance: (a: Alcance) => void;
}

/** Otros componentes que también cambian si se toca el valor del tema (los que no tienen uno propio). */
function tambienCambian(tema: Tema, componente: string, prop: Propiedad): string[] {
  const global = buscarAjustable(componente)?.props[prop];
  return AJUSTABLES.filter((a) => a.componente !== componente && a.props[prop] === global && !tema.componentes[a.componente]?.[prop]).map(
    (a) => a.plural,
  );
}

export function PanelAjustes({ tema, cambiar, elegido, alcance, ponerAlcance }: Props) {
  const aj = elegido ? buscarAjustable(elegido) : undefined;

  if (!aj) {
    return (
      <div className="panel-ajustes" role="region" aria-label="Ajustar con el mouse">
        <p className="panel-ajustes-guia">
          Tocá un botón, campo, tarjeta, modal o aviso de la vista previa y arrastrá sus puntos azules.
        </p>
      </div>
    );
  }

  const ajustar = (prop: Propiedad, valor: number | PartesSombra) =>
    cambiar(aplicarAjuste(tema, aj.componente, prop, valor, alcance), `manija.${aj.componente}.${prop}.${alcance}`);

  const marca = (prop: Propiedad) =>
    valorActual(tema, aj.componente, prop).propio ? (
      <span className="propio">
        Solo {aj.plural} ·{' '}
        <button className="enlace" onClick={() => cambiar(quitarPropio(tema, aj.componente, prop))}>
          usar el del tema
        </button>
      </span>
    ) : null;

  const props = Object.keys(aj.props) as Propiedad[];
  const comparten = alcance === 'tema' ? [...new Set(props.flatMap((p) => tambienCambian(tema, aj.componente, p)))] : [];
  const sombra = props.includes('sombra') ? sombraActual(tema, aj.componente) : null;

  return (
    <div className="panel-ajustes" role="region" aria-label={`Ajustes de ${aj.nombre}`}>
      <div className="panel-ajustes-cabeza">
        <h2>{aj.nombre}</h2>
        <div className="segmentado" role="group" aria-label="Dónde se aplica el cambio">
          <button aria-pressed={alcance === 'tema'} onClick={() => ponerAlcance('tema')}>
            Todo el tema
          </button>
          <button aria-pressed={alcance === 'componente'} onClick={() => ponerAlcance('componente')}>
            Solo {aj.plural}
          </button>
        </div>
      </div>
      {comparten.length > 0 && <p className="chico suave">Con «Todo el tema», lo que cambies acá también cambia en {comparten.join(', ')}.</p>}
      <div className="panel-ajustes-grilla">
        {props
          .filter((p): p is Exclude<Propiedad, 'sombra'> => p !== 'sombra')
          .map((p) => (
            <Deslizador
              key={p}
              etiqueta={RANGOS[p].nombre}
              min={RANGOS[p].min}
              max={RANGOS[p].max}
              valor={numeroActual(tema, aj.componente, p)}
              alCambiar={(v) => ajustar(p, v)}
              extra={marca(p)}
            />
          ))}
      </div>
      {sombra && (
        <fieldset className="panel-ajustes-sombra">
          <legend>
            Sombra {marca('sombra')}
          </legend>
          <div className="panel-ajustes-grilla">
            {(Object.keys(RANGOS_SOMBRA) as (keyof PartesSombra)[]).map((k) => (
              <Deslizador
                key={k}
                etiqueta={RANGOS_SOMBRA[k].nombre}
                min={RANGOS_SOMBRA[k].min}
                max={RANGOS_SOMBRA[k].max}
                valor={sombra[k]}
                unidad={k === 'intensidad' ? 'por ciento' : 'píxeles'}
                alCambiar={(v) => ajustar('sombra', { ...sombra, [k]: v })}
              />
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
