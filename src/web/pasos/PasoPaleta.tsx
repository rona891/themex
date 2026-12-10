import { useMemo } from 'react';
import { aplicarPaleta, chequearContrastes, type Neutro } from '../../compartido/aplicar';
import { aCss, aHex, generarEscala, leerColor, type ColorOklch } from '../../compartido/color';
import { ACENTOS_GENERALES, buscarPersonalidad } from '../../compartido/personalidades';
import { resolver } from '../../compartido/tokens';
import type { PropsPaso } from './comun';

const NEUTROS: [Neutro, string][] = [
  ['frio', 'Fríos'],
  ['neutro', 'Neutros'],
  ['calido', 'Cálidos'],
  ['tintado', 'Teñidos'],
];

const mismo = (a: ColorOklch, b: ColorOklch) => Math.abs(a.l - b.l) < 0.005 && Math.abs(a.c - b.c) < 0.005 && Math.abs(a.h - b.h) < 0.5;

export function PasoPaleta({ tema, cambiar }: PropsPaso) {
  const per = buscarPersonalidad(tema.personalidad);
  const marca = tema.asistente.contexto.colorMarca;
  const actual = tema.asistente.paleta ?? { acento: per?.acento ?? ACENTOS_GENERALES[0]!, neutro: per?.neutro ?? ('neutro' as Neutro) };

  const opciones = useMemo(() => {
    const lista: { color: ColorOklch; nombre: string }[] = [];
    if (marca) lista.push({ color: marca, nombre: 'Tu color de marca' });
    if (per) {
      lista.push({ color: per.acento, nombre: `El de ${per.nombre}` });
      per.acentosAlternativos.forEach((c, i) => lista.push({ color: c, nombre: `Alternativa ${i + 1}` }));
    } else {
      ACENTOS_GENERALES.forEach((c, i) => lista.push({ color: c, nombre: `Opción ${i + 1}` }));
    }
    return lista.map((o) => ({ ...o, escala: generarEscala(o.color).claro }));
  }, [per, marca]);

  const elegirAcento = (acento: ColorOklch) => cambiar(aplicarPaleta(tema, { acento, neutro: actual.neutro }), 'paleta-acento');
  const elegirNeutro = (neutro: Neutro) => cambiar(aplicarPaleta(tema, { acento: actual.acento, neutro }));

  const chequeos = useMemo(() => chequearContrastes((n, modo) => resolver(tema, 'semanticos', n, modo)), [tema]);
  const problemas = chequeos.filter((c) => c.claro < c.minimo || c.oscuro < c.minimo);
  const elegidoEsOtro = !opciones.some((o) => mismo(o.color, actual.acento));

  return (
    <div className="paso">
      <fieldset className="pregunta">
        <legend>Color principal</legend>
        <div className="opciones-color">
          {opciones.map((o) => {
            const elegido = mismo(o.color, actual.acento);
            return (
              <button key={o.nombre} className={`opcion-color ${elegido ? 'elegida' : ''}`} aria-pressed={elegido} onClick={() => elegirAcento(o.color)}>
                <span className="tira" aria-hidden="true">
                  {[2, 5, 8, 10].map((i) => (
                    <span key={i} style={{ background: o.escala[i] }} />
                  ))}
                </span>
                <span>{o.nombre}</span>
              </button>
            );
          })}
        </div>
        <label className={`color-marca ${elegidoEsOtro ? 'elegida' : ''}`}>
          <input type="color" value={aHex(aCss(actual.acento))} onChange={(e) => {
            const c = leerColor(e.target.value);
            if (c) elegirAcento(c);
          }} />
          <span>Otro color…</span>
        </label>
      </fieldset>

      <fieldset className="pregunta">
        <legend>Grises</legend>
        <div className="segmentado" role="group" aria-label="Temperatura de los grises">
          {NEUTROS.map(([v, texto]) => (
            <button key={v} aria-pressed={actual.neutro === v} onClick={() => elegirNeutro(v)}>
              {texto}
            </button>
          ))}
        </div>
      </fieldset>

      <section className="paleta-completa" aria-label="La paleta">
        {(['gris', 'acento'] as const).map((escala) => (
          <div key={escala} className="escala" aria-label={escala === 'gris' ? 'Grises' : 'Color principal'}>
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} title={`Paso ${i + 1}`} style={{ background: tema.primitivos[`${escala}-${i + 1}`]?.valor }} />
            ))}
          </div>
        ))}
      </section>

      <section className="chequeo" aria-live="polite">
        {problemas.length === 0 ? (
          <p className="ok">Todo se lee bien, en claro y en oscuro.</p>
        ) : (
          <ul>
            {problemas.map((c) => (
              <li key={c.que}>
                <strong>{c.que}</strong> se lee poco
                {c.claro < c.minimo && c.oscuro < c.minimo ? '' : c.claro < c.minimo ? ' en claro' : ' en oscuro'}.
                <span className="suave chico"> ({Math.min(c.claro, c.oscuro).toFixed(1)} de {c.minimo} mínimo)</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
