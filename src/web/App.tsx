import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PASOS, type Paso, type Tema } from '../compartido/tema';
import { buscarPersonalidad } from '../compartido/personalidades';
import { ErrorDeTokens, generarCssTokens } from '../compartido/tokens';
import type { ResumenTema } from '../servidor/almacen';
import { api, ErrorApi } from './api';
import { useHistorial } from './historial';
import { Vitrina, type Ancho, type EstadoManijas, type MensajeManija } from './Vitrina';
import { PanelAjustes } from './PanelAjustes';
import { AJUSTABLES, aplicarAjuste, buscarAjustable, datosManijas, RANGOS_SOMBRA, type Alcance } from '../compartido/manijas';
import { PasoContexto } from './pasos/PasoContexto';
import { PasoPersonalidad } from './pasos/PasoPersonalidad';
import { PasoPaleta } from './pasos/PasoPaleta';
import { PasoForma } from './pasos/PasoForma';
import { PasoTipografia } from './pasos/PasoTipografia';
import { PasoProfundidad } from './pasos/PasoProfundidad';
import { PasoMovimiento } from './pasos/PasoMovimiento';

type EstadoGuardado = 'guardado' | 'guardando' | 'pendiente' | { error: string };

export function App() {
  const [temas, setTemas] = useState<ResumenTema[] | null>(null);
  const [abierto, setAbierto] = useState<Tema | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    try {
      const r = await api.listar();
      setTemas(r.temas);
      return r.temas;
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo cargar la lista de temas');
      return [];
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const abrir = async (id: string) => {
    try {
      setAbierto(await api.leer(id));
      setError(null);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo abrir el tema');
    }
  };

  const nuevo = async () => {
    try {
      const t = await api.crear('Tema nuevo');
      await recargar();
      setAbierto(t);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo crear el tema');
    }
  };

  const duplicar = async (id: string) => {
    try {
      const t = await api.duplicar(id);
      await recargar();
      setAbierto(t);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo duplicar el tema');
    }
  };

  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca">themex</div>
        <button className="boton principal ancho" onClick={nuevo}>
          Nuevo tema
        </button>
        <nav aria-label="Temas" className="lista-temas">
          {temas === null && <p className="suave">Cargando…</p>}
          {temas?.length === 0 && <p className="suave">Todavía no hay temas.</p>}
          {temas?.map((t) => (
            <div key={t.id} className={`item-tema ${abierto?.id === t.id ? 'activo' : ''}`}>
              <button className="item-tema-nombre" onClick={() => abrir(t.id)} aria-current={abierto?.id === t.id}>
                {t.nombre}
              </button>
              <button className="icono" title="Duplicar tema" aria-label={`Duplicar ${t.nombre}`} onClick={() => duplicar(t.id)}>
                ⧉
              </button>
            </div>
          ))}
        </nav>
      </aside>

      <main className="principal">
        {error && (
          <div className="caja-error" role="alert">
            {error} <button className="boton" onClick={() => setError(null)}>Cerrar</button>
          </div>
        )}
        {abierto ? (
          <Editor key={abierto.id} inicial={abierto} alGuardar={() => void recargar()} />
        ) : (
          <div className="vacio">
            <h1>Elegí un tema o creá uno nuevo</h1>
            <button className="boton principal" onClick={nuevo}>
              Nuevo tema
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/** Qué parte de la vitrina se muestra en cada paso (la que mejor deja ver el cambio). */
const ENFOCAR: Partial<Record<Paso, string>> = { profundidad: 'modal', movimiento: 'movimiento' };

const PASOS_INFO: Record<Paso, { titulo: string; ayuda: string }> = {
  contexto: { titulo: 'Contexto', ayuda: 'Contanos un poco de la app, así te mostramos lo que más le va.' },
  personalidad: { titulo: 'Personalidad', ayuda: 'Elegí el estilo que más se parezca a lo que imaginás. Después se ajusta todo.' },
  paleta: { titulo: 'Paleta', ayuda: 'El color principal y los grises. El modo oscuro se arma solo.' },
  tipografia: { titulo: 'Letra', ayuda: 'La letra de los títulos, del texto y de los números, y qué tan grande.' },
  forma: { titulo: 'Forma', ayuda: 'Qué tan redondeadas son las esquinas y qué tan marcados los bordes.' },
  profundidad: { titulo: 'Sombras', ayuda: 'Cómo se separan las cosas del fondo.' },
  movimiento: { titulo: 'Movimiento', ayuda: 'Qué tan rápido y de qué manera aparecen las cosas.' },
};

function Editor({ inicial, alGuardar }: { inicial: Tema; alGuardar: () => void }) {
  const h = useHistorial(inicial);
  const tema = h.valor;
  const [modo, setModo] = useState<'claro' | 'oscuro'>(() => {
    const per = buscarPersonalidad(inicial.personalidad);
    if (per) return per.oscuroPorDefecto ? 'oscuro' : 'claro';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  });
  const [ancho, setAncho] = useState<Ancho>('pc');
  const [pulsoAnimar, setPulsoAnimar] = useState(0);
  // Ajustar con el mouse: si está prendido, qué componente se eligió y si el cambio vale para todo el tema o solo para él.
  const [ajustando, setAjustando] = useState(false);
  const [elegido, setElegido] = useState<string | null>(null);
  const [alcance, setAlcance] = useState<Alcance>('tema');
  const temaRef = useRef(tema);
  temaRef.current = tema;
  const alcanceRef = useRef(alcance);
  alcanceRef.current = alcance;
  const [guardado, setGuardado] = useState<EstadoGuardado>('guardado');
  const [paso, setPaso] = useState<Paso>(() => PASOS.find((p) => !inicial.asistente.pasosHechos.includes(p)) ?? PASOS[PASOS.length - 1]!);
  const ultimoGuardado = useRef(inicial);
  const cuerpoPaso = useRef<HTMLDivElement>(null);

  // CSS del tema. Si un alias está roto, se muestra el último CSS válido y un aviso.
  const ultimoCss = useRef('');
  const { css, problema } = useMemo(() => {
    try {
      ultimoCss.current = generarCssTokens(tema);
      return { css: ultimoCss.current, problema: null };
    } catch (e) {
      return { css: ultimoCss.current, problema: e instanceof ErrorDeTokens ? e.message : 'Error en el tema' };
    }
  }, [tema]);

  // Guardado automático, medio segundo después del último cambio.
  useEffect(() => {
    if (tema === ultimoGuardado.current) return;
    setGuardado('pendiente');
    const t = setTimeout(async () => {
      setGuardado('guardando');
      try {
        await api.guardar(tema);
        ultimoGuardado.current = tema;
        setGuardado('guardado');
        alGuardar();
      } catch (e) {
        setGuardado({ error: e instanceof ErrorApi ? e.message : 'No se pudo guardar' });
      }
    }, 500);
    return () => clearTimeout(t);
  }, [tema, alGuardar]);

  // Si queda algo sin guardar al cerrar la pestaña, recargar o abrir otro tema, se manda igual (nada se pierde).
  const temaActual = useRef(tema);
  temaActual.current = tema;
  useEffect(() => {
    const guardarYa = () => {
      if (temaActual.current !== ultimoGuardado.current) {
        api.guardarAlSalir(temaActual.current);
        ultimoGuardado.current = temaActual.current;
      }
    };
    window.addEventListener('pagehide', guardarYa);
    return () => {
      window.removeEventListener('pagehide', guardarYa);
      guardarYa(); // al cambiar de tema
    };
  }, []);

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (fuera de los campos de texto, que tienen su propio deshacer).
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const enTexto = e.target instanceof HTMLElement && e.target.matches('input[type="text"], input[type="number"], textarea');
      if (enTexto || !(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) (e.preventDefault(), h.deshacer());
      else if ((k === 'z' && e.shiftKey) || k === 'y') (e.preventDefault(), h.rehacer());
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [h.deshacer, h.rehacer]);

  const estadoManijas = useMemo<EstadoManijas>(
    () => ({
      activo: ajustando,
      selectores: AJUSTABLES.map((a) => ({ componente: a.componente, selector: a.selector })),
      elegido: ajustando && elegido ? datosManijas(tema, elegido) : null,
    }),
    [ajustando, elegido, tema],
  );

  const alElegir = useCallback((c: string) => {
    if (buscarAjustable(c)) setElegido(c);
  }, []);

  // Lo que llega de la vitrina se revisa antes de usarlo (componente y propiedad conocidos, números finitos).
  const alArrastrar = useCallback(
    (m: MensajeManija) => {
      const aj = buscarAjustable(m.componente);
      if (!aj || !(m.prop in aj.props)) return;
      const finito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
      const valido =
        m.prop === 'sombra'
          ? typeof m.valor === 'object' && m.valor !== null && Object.keys(RANGOS_SOMBRA).every((k) => finito((m.valor as unknown as Record<string, unknown>)[k]))
          : finito(m.valor);
      if (!valido) return;
      h.cambiar(aplicarAjuste(temaRef.current, m.componente, m.prop, m.valor, alcanceRef.current), `manija.${m.componente}.${m.prop}.${alcanceRef.current}`);
    },
    [h.cambiar],
  );

  const terminarAjuste = () => {
    setAjustando(false);
    setElegido(null);
  };

  // Escape termina de ajustar.
  useEffect(() => {
    if (!ajustando) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') terminarAjuste();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [ajustando]);

  const irA = (p: Paso) => {
    setPaso(p);
    cuerpoPaso.current?.scrollTo({ top: 0 });
  };

  /** Marca el paso como hecho y pasa al siguiente (regla: avanza sola, un solo botón principal). */
  const seguir = () => {
    const hechos = tema.asistente.pasosHechos.includes(paso) ? tema.asistente.pasosHechos : [...tema.asistente.pasosHechos, paso];
    // Seguir sin elegir personalidad = saltearla (un solo camino para lo mismo).
    const salteada = paso === 'personalidad' ? !tema.personalidad : tema.asistente.personalidadSalteada;
    if (hechos !== tema.asistente.pasosHechos || salteada !== tema.asistente.personalidadSalteada) {
      h.cambiar({ ...tema, asistente: { ...tema.asistente, pasosHechos: hechos, personalidadSalteada: salteada } });
    }
    const siguiente = PASOS[PASOS.indexOf(paso) + 1];
    if (siguiente) irA(siguiente);
  };

  const props = { tema, cambiar: h.cambiar, ponerModo: setModo };
  const ultimo = paso === PASOS[PASOS.length - 1];

  const textoGuardado =
    typeof guardado === 'object' ? guardado.error : guardado === 'guardado' ? 'Guardado' : guardado === 'guardando' ? 'Guardando…' : 'Sin guardar';

  return (
    <div className="editor">
      <header className="editor-cabecera">
        <input
          type="text"
          className="nombre-tema"
          aria-label="Nombre del tema"
          value={tema.nombre}
          maxLength={80}
          onChange={(e) => h.cambiar({ ...tema, nombre: e.target.value || ' ' }, 'nombre')}
        />
        <div className="acciones-cabecera">
          <button className="boton" onClick={h.deshacer} disabled={!h.puedeDeshacer} title="Deshacer (Ctrl+Z)">
            Deshacer
          </button>
          <button className="boton" onClick={h.rehacer} disabled={!h.puedeRehacer} title="Rehacer (Ctrl+Shift+Z)">
            Rehacer
          </button>
          <span className={`estado-guardado ${typeof guardado === 'object' ? 'con-error' : ''}`} role="status">
            {textoGuardado}
          </span>
        </div>
      </header>

      {problema && (
        <div className="caja-error" role="alert">
          El tema tiene un problema y la vista muestra la última versión que andaba: {problema}
        </div>
      )}

      <div className="editor-cuerpo">
        <section className="asistente" aria-label="Asistente">
          <nav className="pasos" aria-label="Pasos">
            <ol>
              {PASOS.map((p, i) => {
                const hecho = tema.asistente.pasosHechos.includes(p) || (p === 'personalidad' && tema.asistente.personalidadSalteada);
                return (
                  <li key={p}>
                    <button className={`paso-boton ${p === paso ? 'actual' : ''} ${hecho ? 'hecho' : ''}`} aria-current={p === paso ? 'step' : undefined} onClick={() => irA(p)}>
                      <span className="paso-numero" aria-hidden="true">{hecho && p !== paso ? '✓' : i + 1}</span>
                      {PASOS_INFO[p].titulo}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="paso-cuerpo" ref={cuerpoPaso}>
            <h2>{PASOS_INFO[paso].titulo}</h2>
            <p className="suave paso-ayuda">{PASOS_INFO[paso].ayuda}</p>
            {paso === 'contexto' && <PasoContexto {...props} />}
            {paso === 'personalidad' && <PasoPersonalidad {...props} />}
            {paso === 'paleta' && <PasoPaleta {...props} />}
            {paso === 'tipografia' && <PasoTipografia {...props} />}
            {paso === 'forma' && <PasoForma {...props} />}
            {paso === 'profundidad' && <PasoProfundidad {...props} />}
            {paso === 'movimiento' && <PasoMovimiento {...props} animar={() => setPulsoAnimar((n) => n + 1)} />}
          </div>
          <footer className="paso-pie">
            <button className="boton principal" onClick={seguir}>
              {ultimo ? 'Listo' : paso === 'personalidad' && !tema.personalidad ? 'Seguir sin elegir' : 'Seguir'}
            </button>
            {PASOS.indexOf(paso) > 0 && (
              <button className="enlace" onClick={() => irA(PASOS[PASOS.indexOf(paso) - 1]!)}>
                Volver
              </button>
            )}
          </footer>
        </section>

        <section className="vista" aria-label="Vista previa">
          <div className="barra-vista">
            <Segmentado
              etiqueta="Modo"
              opciones={[
                ['claro', 'Claro'],
                ['oscuro', 'Oscuro'],
              ]}
              valor={modo}
              alCambiar={setModo}
            />
            <Segmentado
              etiqueta="Ancho"
              opciones={[
                ['pc', 'PC'],
                ['celular', 'Celular'],
              ]}
              valor={ancho}
              alCambiar={setAncho}
            />
            <button className="boton boton-ajustar" aria-pressed={ajustando} onClick={() => (ajustando ? terminarAjuste() : setAjustando(true))}>
              {ajustando ? 'Terminar de ajustar' : 'Ajustar con el mouse'}
            </button>
          </div>
          {ajustando && (
            <PanelAjustes tema={tema} cambiar={h.cambiar} elegido={elegido} alcance={alcance} ponerAlcance={setAlcance} />
          )}
          <Vitrina
            css={css}
            modo={modo}
            ancho={ancho}
            pulsoAnimar={pulsoAnimar}
            enfocar={ajustando ? undefined : ENFOCAR[paso]}
            manijas={estadoManijas}
            alElegir={alElegir}
            alArrastrar={alArrastrar}
          />
        </section>
      </div>
    </div>
  );
}

function Segmentado<T extends string>(p: { etiqueta: string; opciones: [T, string][]; valor: T; alCambiar: (v: T) => void }) {
  return (
    <div className="segmentado" role="group" aria-label={p.etiqueta}>
      {p.opciones.map(([v, texto]) => (
        <button key={v} aria-pressed={p.valor === v} onClick={() => p.alCambiar(v)}>
          {texto}
        </button>
      ))}
    </div>
  );
}
