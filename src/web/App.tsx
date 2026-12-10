import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Tema } from '../compartido/tema';
import { ErrorDeTokens, generarCssTokens } from '../compartido/tokens';
import type { ResumenTema } from '../servidor/almacen';
import { api, ErrorApi } from './api';
import { useHistorial } from './historial';
import { Vitrina, type Ancho } from './Vitrina';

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

/** Lee un número en px de un token ("8px" → 8). */
function px(valor: string | undefined, porDefecto: number): number {
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec(valor ?? '');
  return m ? Number(m[1]) : porDefecto;
}

function Editor({ inicial, alGuardar }: { inicial: Tema; alGuardar: () => void }) {
  const h = useHistorial(inicial);
  const tema = h.valor;
  const [modo, setModo] = useState<'claro' | 'oscuro'>('claro');
  const [ancho, setAncho] = useState<Ancho>('pc');
  const [guardado, setGuardado] = useState<EstadoGuardado>('guardado');
  const ultimoGuardado = useRef(inicial);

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

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (fuera de los campos de texto, que tienen su propio deshacer).
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      const enTexto = e.target instanceof HTMLElement && e.target.matches('input[type="text"], textarea');
      if (enTexto || !(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) (e.preventDefault(), h.deshacer());
      else if ((k === 'z' && e.shiftKey) || k === 'y') (e.preventDefault(), h.rehacer());
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [h.deshacer, h.rehacer]);

  const cambiarSemantico = (nombre: string, valor: string) => {
    const actual = tema.semanticos[nombre];
    if (!actual) return;
    h.cambiar({ ...tema, semanticos: { ...tema.semanticos, [nombre]: { ...actual, valor } } }, `semanticos.${nombre}`);
  };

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
        <section className="controles" aria-label="Ajustes">
          <h2>Forma</h2>
          <Deslizador
            etiqueta="Esquinas de controles"
            valor={px(tema.semanticos['radio-control']?.valor, 4)}
            max={24}
            alCambiar={(v) => cambiarSemantico('radio-control', `${v}px`)}
          />
          <Deslizador
            etiqueta="Esquinas de tarjetas y modales"
            valor={px(tema.semanticos['radio-contenedor']?.valor, 6)}
            max={40}
            alCambiar={(v) => cambiarSemantico('radio-contenedor', `${v}px`)}
          />
          <Deslizador
            etiqueta="Grosor de bordes"
            valor={px(tema.semanticos['borde-grosor']?.valor, 1)}
            max={4}
            alCambiar={(v) => cambiarSemantico('borde-grosor', `${v}px`)}
          />
          <p className="suave chico">Esto es el esqueleto: el asistente paso a paso y las manijas vienen en la próxima etapa.</p>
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
          </div>
          <Vitrina css={css} modo={modo} ancho={ancho} />
        </section>
      </div>
    </div>
  );
}

function Deslizador(p: { etiqueta: string; valor: number; max: number; alCambiar: (v: number) => void }) {
  const id = `d-${p.etiqueta.replace(/\W+/g, '-')}`;
  return (
    <div className="deslizador">
      <label htmlFor={id}>{p.etiqueta}</label>
      <div className="deslizador-fila">
        <input id={id} type="range" min={0} max={p.max} step={1} value={p.valor} onChange={(e) => p.alCambiar(Number(e.target.value))} />
        <input
          type="number"
          className="entrada numero"
          aria-label={`${p.etiqueta} (en píxeles)`}
          min={0}
          max={p.max}
          value={p.valor}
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
