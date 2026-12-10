/**
 * La vitrina va aislada en un iframe: el tema que se diseña no se mezcla con el estilo de la propia themex.
 * El iframe se arma una sola vez; los cambios del tema le llegan por postMessage (sin recargar ni parpadear).
 * sandbox="allow-scripts" sin allow-same-origin: el contenido no puede tocar la app.
 */
import { useEffect, useMemo, useRef } from 'react';
import { documentoVitrina } from '../compartido/vitrina';
import { SCRIPT_MANIJAS } from './manijasVitrina';
import type { Propiedad, PartesSombra } from '../compartido/manijas';

export interface EstadoManijas {
  activo: boolean;
  selectores: { componente: string; selector: string }[];
  elegido: { componente: string; selector: string; valores: Partial<Record<Propiedad, number | PartesSombra>> } | null;
}
export interface MensajeManija {
  componente: string;
  prop: Propiedad;
  valor: number | PartesSombra;
  fin: boolean;
}

const SCRIPT_RECEPTOR = `
window.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.tipo === 'tokens') document.getElementById('tokens').textContent = m.css;
  if (m.tipo === 'modo') document.documentElement.setAttribute('data-modo', m.modo);
  if (m.tipo === 'enfocar') {
    const el = document.querySelector('[data-componente="' + m.componente + '"]');
    if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  if (m.tipo === 'animar') {
    document.querySelectorAll('.mov-escenario').forEach((el) => {
      el.scrollIntoView({ block: 'center' });
      const panel = el.querySelector('.mov-panel');
      el.classList.remove('activo');
      panel.style.transition = 'none';
      void panel.offsetWidth;
      panel.style.transition = '';
      requestAnimationFrame(() => el.classList.add('activo'));
    });
  }
});
parent.postMessage({ tipo: 'vitrina-lista' }, '*');
`;

export type Ancho = 'pc' | 'celular';

export function Vitrina({
  css,
  modo,
  ancho,
  pulsoAnimar = 0,
  enfocar,
  manijas,
  alElegir,
  alArrastrar,
}: {
  css: string;
  modo: 'claro' | 'oscuro';
  ancho: Ancho;
  pulsoAnimar?: number;
  /** Componente de la vitrina que se muestra (data-componente): baja solo hasta él cuando cambia el tema o el paso. */
  enfocar?: string;
  manijas?: EstadoManijas;
  alElegir?: (componente: string) => void;
  alArrastrar?: (m: MensajeManija) => void;
}) {
  const marco = useRef<HTMLIFrameElement>(null);
  const ultimo = useRef({ css, modo, enfocar, manijas, alElegir, alArrastrar });
  ultimo.current = { css, modo, enfocar, manijas, alElegir, alArrastrar };

  // El documento se arma con el CSS del primer render y no cambia más (por eso las dependencias vacías).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const srcDoc = useMemo(() => documentoVitrina(css, { modo, script: SCRIPT_RECEPTOR + SCRIPT_MANIJAS, hojaFuentes: '/fuentes/catalogo.css' }), []);

  const enviar = () => {
    const w = marco.current?.contentWindow;
    if (!w) return;
    w.postMessage({ tipo: 'tokens', css: ultimo.current.css }, '*');
    w.postMessage({ tipo: 'modo', modo: ultimo.current.modo }, '*');
    if (ultimo.current.enfocar) w.postMessage({ tipo: 'enfocar', componente: ultimo.current.enfocar }, '*');
    if (ultimo.current.manijas) w.postMessage({ tipo: 'manijas', ...ultimo.current.manijas }, '*');
  };

  useEffect(enviar, [css, modo, enfocar, manijas]);

  // Cada vez que cambia el pulso, la vitrina vuelve a mostrar la animación.
  useEffect(() => {
    if (pulsoAnimar) marco.current?.contentWindow?.postMessage({ tipo: 'animar' }, '*');
  }, [pulsoAnimar]);

  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.source !== marco.current?.contentWindow) return;
      const d = e.data ?? {};
      if (d.tipo === 'vitrina-lista') enviar();
      if (d.tipo === 'elegir' && typeof d.componente === 'string') ultimo.current.alElegir?.(d.componente);
      if (d.tipo === 'manija' && typeof d.componente === 'string') ultimo.current.alArrastrar?.(d as MensajeManija);
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
  }, []);

  return (
    <div className={`vitrina-marco vitrina-${ancho}`}>
      <iframe ref={marco} title="Vitrina del tema" sandbox="allow-scripts" srcDoc={srcDoc} />
    </div>
  );
}
