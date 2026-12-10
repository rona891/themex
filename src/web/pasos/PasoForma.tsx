import type { PropsPaso } from './comun';

/** Lee un número en px de un token ("8px" → 8). */
function px(valor: string | undefined, porDefecto: number): number {
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec(valor ?? '');
  return m ? Number(m[1]) : porDefecto;
}

export function PasoForma({ tema, cambiar }: PropsPaso) {
  const cambiarSemantico = (nombre: string, valor: string) => {
    const actual = tema.semanticos[nombre];
    if (!actual) return;
    cambiar({ ...tema, semanticos: { ...tema.semanticos, [nombre]: { ...actual, valor } } }, `semanticos.${nombre}`);
  };
  return (
    <div className="paso">
      <Deslizador
        etiqueta="Esquinas de botones y campos"
        valor={px(tema.semanticos['radio-control']?.valor, 4)}
        max={24}
        alCambiar={(v) => cambiarSemantico('radio-control', `${v}px`)}
      />
      <Deslizador
        etiqueta="Esquinas de tarjetas y ventanas"
        valor={px(tema.semanticos['radio-contenedor']?.valor, 6)}
        max={40}
        alCambiar={(v) => cambiarSemantico('radio-contenedor', `${v}px`)}
      />
      <Deslizador
        etiqueta="Grosor de los bordes"
        valor={px(tema.semanticos['borde-grosor']?.valor, 1)}
        max={4}
        alCambiar={(v) => cambiarSemantico('borde-grosor', `${v}px`)}
      />
    </div>
  );
}

function Deslizador(p: { etiqueta: string; valor: number; max: number; alCambiar: (v: number) => void }) {
  const id = `d-${p.etiqueta.replace(/\W+/g, '-')}`;
  const valor = Math.min(p.valor, p.max);
  return (
    <div className="deslizador">
      <label htmlFor={id}>{p.etiqueta}</label>
      <div className="deslizador-fila">
        <input id={id} type="range" min={0} max={p.max} step={1} value={valor} onChange={(e) => p.alCambiar(Number(e.target.value))} />
        <input
          type="number"
          className="entrada numero"
          aria-label={`${p.etiqueta} (en píxeles)`}
          min={0}
          max={p.max}
          value={valor}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) p.alCambiar(Math.max(0, Math.min(p.max, Math.round(v))));
          }}
        />
        <span className="suave">px</span>
      </div>
    </div>
  );
}
