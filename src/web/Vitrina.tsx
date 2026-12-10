/**
 * La vitrina va aislada en un iframe: el tema que se diseña no se mezcla con el estilo de la propia themex.
 * El iframe se arma una sola vez; los cambios del tema le llegan por postMessage (sin recargar ni parpadear).
 * sandbox="allow-scripts" sin allow-same-origin: el contenido no puede tocar la app.
 */
import { useEffect, useMemo, useRef } from 'react';
import { documentoVitrina } from '../compartido/vitrina';

const SCRIPT_RECEPTOR = `
window.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.tipo === 'tokens') document.getElementById('tokens').textContent = m.css;
  if (m.tipo === 'modo') document.documentElement.setAttribute('data-modo', m.modo);
});
parent.postMessage({ tipo: 'vitrina-lista' }, '*');
`;

export type Ancho = 'pc' | 'celular';

export function Vitrina({ css, modo, ancho }: { css: string; modo: 'claro' | 'oscuro'; ancho: Ancho }) {
  const marco = useRef<HTMLIFrameElement>(null);
  const ultimo = useRef({ css, modo });
  ultimo.current = { css, modo };

  // El documento se arma con el CSS del primer render y no cambia más (por eso las dependencias vacías).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const srcDoc = useMemo(() => documentoVitrina(css, { modo, script: SCRIPT_RECEPTOR }), []);

  const enviar = () => {
    const w = marco.current?.contentWindow;
    if (!w) return;
    w.postMessage({ tipo: 'tokens', css: ultimo.current.css }, '*');
    w.postMessage({ tipo: 'modo', modo: ultimo.current.modo }, '*');
  };

  useEffect(enviar, [css, modo]);

  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.source === marco.current?.contentWindow && e.data?.tipo === 'vitrina-lista') enviar();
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
