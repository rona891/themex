import { useMemo, type CSSProperties } from 'react';
import { aplicarPaleta, aplicarPersonalidad } from '../../compartido/aplicar';
import { PERSONALIDADES, type Personalidad } from '../../compartido/personalidades';
import { crearTemaSemilla } from '../../compartido/semilla';
import { variablesResueltas } from '../../compartido/tokens';
import type { Tema } from '../../compartido/tema';
import type { PropsPaso } from './comun';

const PARA_TRABAJO = ['empresarial', 'densa', 'nocturna', 'suiza', 'industrial', 'papel', 'chill', 'terminal'];
const PARA_PRESENTAR = ['editorial', 'lujo', 'organica', 'vidrio', 'y2k', 'cyberpunk', 'jugueton', 'brutalista'];

/** Aplica la personalidad, pero si el usuario tiene color de marca, lo respeta. */
export function aplicarConMarca(tema: Tema, per: Personalidad): Tema {
  const t = aplicarPersonalidad(tema, per);
  const marca = tema.asistente.contexto.colorMarca;
  return marca ? aplicarPaleta(t, { acento: marca, neutro: per.neutro }) : t;
}

export function PasoPersonalidad({ tema, cambiar, ponerModo, seguir }: PropsPaso & { seguir: () => void }) {
  const uso = tema.asistente.contexto.uso;

  // Primero las que mejor van con lo que contestó en Contexto.
  const grupos = useMemo(() => {
    const recomendadas = uso === 'trabajo' ? PARA_TRABAJO : uso === 'presentar' ? PARA_PRESENTAR : null;
    if (!recomendadas) return [{ titulo: null, lista: PERSONALIDADES }];
    return [
      { titulo: 'Van bien con lo que contaste', lista: PERSONALIDADES.filter((p) => recomendadas.includes(p.id)) },
      { titulo: 'Otras', lista: PERSONALIDADES.filter((p) => !recomendadas.includes(p.id)) },
    ];
  }, [uso]);

  // Muestras de cada personalidad (sobre la semilla, con la marca si hay).
  const muestras = useMemo(() => {
    const base = crearTemaSemilla('muestra', new Date(0));
    base.asistente.contexto = tema.asistente.contexto;
    return Object.fromEntries(
      PERSONALIDADES.map((p) => [p.id, variablesResueltas(aplicarConMarca(base, p), p.oscuroPorDefecto ? 'oscuro' : 'claro')]),
    );
  }, [tema.asistente.contexto]);

  const elegir = (p: Personalidad) => {
    cambiar(aplicarConMarca(tema, p));
    ponerModo(p.oscuroPorDefecto ? 'oscuro' : 'claro');
  };

  const saltear = () => {
    cambiar({ ...tema, personalidad: null, asistente: { ...tema.asistente, personalidadSalteada: true } });
    seguir();
  };

  return (
    <div className="paso">
      {grupos.map((g) => (
        <section key={g.titulo ?? 'todas'} className="grupo-personalidades" aria-label={g.titulo ?? 'Personalidades'}>
          {g.titulo && <h3 className="subtitulo">{g.titulo}</h3>}
          <div className="grilla-personalidades">
            {g.lista.map((p) => (
              <button
                key={p.id}
                className={`tarjeta-personalidad ${tema.personalidad === p.id ? 'elegida' : ''}`}
                aria-pressed={tema.personalidad === p.id}
                onClick={() => elegir(p)}
              >
                <Muestra vars={muestras[p.id]!} />
                <span className="tarjeta-personalidad-nombre">{p.nombre}</span>
                <span className="tarjeta-personalidad-desc">{p.descripcion}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <button className="enlace" onClick={saltear}>
        Saltear este paso
      </button>
    </div>
  );
}

/** Una mini pantalla pintada con las variables de la personalidad. */
function Muestra({ vars }: { vars: Record<string, string> }) {
  return (
    <span className="muestra" style={vars as CSSProperties} aria-hidden="true">
      <span className="muestra-titulo">Pedidos</span>
      <span className="muestra-tarjeta">
        <span className="muestra-linea" />
        <span className="muestra-linea corta" />
      </span>
      <span className="muestra-fila">
        <span className="muestra-boton">Guardar</span>
        <span className="muestra-boton secundario">Cancelar</span>
      </span>
    </span>
  );
}
