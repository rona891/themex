import { useEffect, useMemo, useState } from 'react';
import { aplicarCombinacion, aplicarTamanos, COMBINACIONES, ESCALAS, familiaCss, type Combinacion } from '../../compartido/tipografia';
import type { PropsPaso } from './comun';

const MUESTRA_NUMEROS = '1.234,50';

/**
 * ¿Los números de esta letra tienen todos el mismo ancho? (si no, las columnas de una tabla no quedan alineadas)
 * Se mide en el navegador con la letra ya cargada.
 */
async function numerosParejos(familia: string): Promise<boolean> {
  try {
    await document.fonts.load(`16px "${familia}"`);
  } catch {
    /* si no carga, se mide con la de respaldo */
  }
  const medir = (texto: string) => {
    const s = document.createElement('span');
    s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:16px "${familia}";font-variant-numeric:tabular-nums`;
    s.textContent = texto;
    document.body.appendChild(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return w;
  };
  return Math.abs(medir('1111111111') - medir('0000000000')) < 0.5;
}

export function PasoTipografia({ tema, cambiar }: PropsPaso) {
  const per = tema.personalidad;
  const elegida = tema.asistente.combinacion;

  const grupos = useMemo(() => {
    const recomendadas = per ? COMBINACIONES.filter((c) => c.para.includes(per)) : [];
    const otras = COMBINACIONES.filter((c) => !recomendadas.includes(c));
    return recomendadas.length
      ? [
          { titulo: 'Van con tu personalidad', lista: recomendadas },
          { titulo: 'Otras', lista: otras },
        ]
      : [{ titulo: null, lista: otras }];
  }, [per]);

  // Primero solo las que van con la personalidad; el resto se despliega (si la elegida está entre "otras", se ve).
  const [verTodas, setVerTodas] = useState(false);
  const mostrarOtras = grupos.length === 1 || verTodas || grupos[1]!.lista.some((c) => c.id === elegida);

  const [parejos, setParejos] = useState<Record<string, boolean>>({});
  useEffect(() => {
    let vivo = true;
    void Promise.all(COMBINACIONES.map(async (c) => [c.id, await numerosParejos(c.numeros.nombre)] as const)).then((r) => {
      if (vivo) setParejos(Object.fromEntries(r));
    });
    return () => {
      vivo = false;
    };
  }, []);

  const elegir = (c: Combinacion) =>
    cambiar({ ...aplicarCombinacion(tema, c), asistente: { ...tema.asistente, combinacion: c.id } });

  const escala = tema.asistente.escala ?? { base: Number.parseInt(tema.semanticos['texto-normal']?.valor ?? '15', 10) || 15, razon: 1.2 };
  const ponerEscala = (base: number, razon: number, clave?: string) =>
    cambiar({ ...aplicarTamanos(tema, base, razon), asistente: { ...tema.asistente, escala: { base, razon } } }, clave);

  return (
    <div className="paso">
      <fieldset className="pregunta">
        <legend>Tamaño de la letra</legend>
        <div className="deslizador-fila">
          <span className="chico suave" aria-hidden="true">A</span>
          <input
            type="range"
            min={12}
            max={20}
            step={1}
            value={escala.base}
            aria-label="Tamaño de la letra"
            onChange={(e) => ponerEscala(Number(e.target.value), escala.razon, 'tamano-letra')}
          />
          <span className="grande" aria-hidden="true">A</span>
        </div>
      </fieldset>

      <fieldset className="pregunta">
        <legend>Diferencia entre títulos y texto</legend>
        <div className="segmentado" role="group" aria-label="Diferencia entre títulos y texto">
          {ESCALAS.map((e) => (
            <button key={e.id} aria-pressed={Math.abs(escala.razon - e.razon) < 0.001} onClick={() => ponerEscala(escala.base, e.razon)}>
              {e.nombre}
            </button>
          ))}
        </div>
      </fieldset>

      {grupos.slice(0, mostrarOtras ? 2 : 1).map((g) => (
        <section key={g.titulo ?? 'todas'} aria-label={g.titulo ?? 'Combinaciones de letras'}>
          {g.titulo && <h3 className="subtitulo">{g.titulo}</h3>}
          <div className="lista-letras">
            {g.lista.map((c) => (
              <button key={c.id} className={`opcion-letra ${elegida === c.id ? 'elegida' : ''}`} aria-pressed={elegida === c.id} onClick={() => elegir(c)}>
                <span className="letra-titulo" style={{ fontFamily: familiaCss(c.titulos) }}>
                  {c.nombre}
                </span>
                <span className="letra-texto" style={{ fontFamily: familiaCss(c.texto) }}>
                  El depósito recibió 14 pedidos nuevos.
                </span>
                <span className="letra-pie">
                  <span style={{ fontFamily: familiaCss(c.numeros), fontVariantNumeric: 'tabular-nums' }}>{MUESTRA_NUMEROS}</span>
                  {parejos[c.id] === false && <span className="aviso-chico">Los números no quedan alineados en tablas</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {!mostrarOtras && (
        <button className="boton" onClick={() => setVerTodas(true)}>
          Ver más letras ({grupos[1]!.lista.length})
        </button>
      )}
    </div>
  );
}
