import { aplicarMovimiento, movimientoActual, OPCIONES_CARACTER, OPCIONES_VELOCIDAD } from '../../compartido/movimiento';
import { Pregunta, type PropsPaso } from './comun';

export function PasoMovimiento({ tema, cambiar, animar }: PropsPaso & { animar: () => void }) {
  const actual = movimientoActual(tema);
  const velocidad = actual.velocidad ?? 'normal';
  const caracter = actual.caracter ?? 'suave';
  const uso = tema.asistente.contexto.uso;
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const elegir = (v: typeof velocidad, c: typeof caracter) => {
    cambiar(aplicarMovimiento(tema, v, c));
    // Al elegir, se muestra cómo queda en la vitrina.
    setTimeout(animar, 50);
  };

  return (
    <div className="paso">
      <Pregunta
        titulo="¿Qué tan rápido?"
        nombre="velocidad"
        valor={velocidad}
        alElegir={(v) => elegir(v, caracter)}
        opciones={OPCIONES_VELOCIDAD.map((o) => ({ valor: o.id, texto: o.nombre, detalle: o.detalle }))}
      />
      {velocidad === 'lenta' && uso === 'trabajo' && (
        <p className="aviso-chico">Para una app de trabajo, lo lento termina cansando.</p>
      )}
      {velocidad !== 'instantanea' && (
        <fieldset className="pregunta">
          <legend>¿Qué tipo de animación?</legend>
          <div className="fichas" role="group" aria-label="Tipo de animación">
            {OPCIONES_CARACTER.map((o) => (
              <button key={o.id} aria-pressed={caracter === o.id} onClick={() => elegir(velocidad, o.id)}>
                {o.nombre}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <button className="boton" onClick={animar}>
        Ver la animación
      </button>
      {reducido && (
        <p className="chico suave">Tu compu tiene las animaciones reducidas, así que la muestra aparece sin moverse.</p>
      )}
    </div>
  );
}
