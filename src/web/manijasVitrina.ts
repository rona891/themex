/**
 * Script que corre DENTRO de la vitrina (iframe aislado) para dibujar y arrastrar las manijas.
 * No toca el tema: le avisa a la app por postMessage ('elegir', 'manija') y la app decide y guarda.
 *
 * Recibe: { tipo: 'manijas', activo, selectores: [{componente, selector}], elegido: null | {componente, selector, valores} }
 * Manda:  { tipo: 'elegir', componente }   { tipo: 'manija', componente, prop, valor, fin }
 *
 * Las manijas usan un azul "de herramienta" fijo (no el del tema) para que se vean igual sobre cualquier tema.
 */
export const SCRIPT_MANIJAS = `
(() => {
  const AZUL = '#2563eb';
  const estilo = document.createElement('style');
  estilo.textContent = \`
    .ajustando [data-ajustable] { cursor: pointer; }
    .ajustando [data-ajustable]:hover { outline: 2px dashed \${AZUL}; outline-offset: 4px; }
    .ajustando [data-elegido] { outline: 2px solid \${AZUL}; outline-offset: 4px; }
    .manijas-capa { position: absolute; left: 0; top: 0; width: 0; height: 0; z-index: 2147483000; }
    .manija {
      position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%;
      background: #fff; border: 2px solid \${AZUL}; box-shadow: 0 0 0 2px #fff, 0 1px 4px rgb(0 0 0 / .35);
      touch-action: none; cursor: grab; padding: 0;
    }
    /* Área de toque más grande que el punto: 28px con mouse, 44px con el dedo. */
    .manija::before { content: ''; position: absolute; left: 50%; top: 50%; width: 28px; height: 28px; transform: translate(-50%, -50%); border-radius: 50%; }
    @media (pointer: coarse) { .manija::before { width: 44px; height: 44px; } }
    .manija:hover, .manija:focus-visible, .manija.activa { background: \${AZUL}; outline: none; }
    .manija.activa { cursor: grabbing; }
    .manija[data-prop="relleno"] { width: 8px; height: 22px; margin: -11px 0 0 -4px; border-radius: 4px; cursor: ew-resize; }
    .manija[data-prop="borde"] { width: 22px; height: 8px; margin: -4px 0 0 -11px; border-radius: 4px; cursor: ns-resize; }
    .manija[data-prop="texto"] { width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 6px; cursor: ns-resize;
      font: 700 12px/18px system-ui, sans-serif; color: \${AZUL}; text-align: center; }
    .manija[data-prop="texto"]:hover, .manija[data-prop="texto"].activa { color: #fff; }
    .manija-valor {
      position: absolute; transform: translate(12px, -30px); white-space: nowrap; pointer-events: none;
      font: 600 12px/1 system-ui, sans-serif; color: #fff; background: #111; padding: 5px 7px; border-radius: 4px;
    }
    .relleno-guia { position: absolute; border-left: 1px dashed \${AZUL}; pointer-events: none; }
  \`;
  document.head.appendChild(estilo);
  const capa = document.createElement('div');
  capa.className = 'manijas-capa';
  document.body.appendChild(capa);

  const NOMBRES = { radio: 'Esquinas', borde: 'Borde', relleno: 'Espacio interno', sombra: 'Sombra', texto: 'Tamaño de letra' };
  let estado = { activo: false, selectores: [], elegido: null };
  let arrastre = null;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
  const RANGO = { radio: [0, 48], borde: [0, 6], relleno: [0, 64], texto: [11, 28] };

  function caja(el) {
    const r = el.getBoundingClientRect();
    return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY, w: r.width, h: r.height };
  }

  // Dónde va cada manija según el valor actual (la manija sigue al valor).
  function posicion(prop, v, c) {
    if (prop === 'radio') return [c.l + 4 + v * 0.5, c.t + 4 + v * 0.5];
    if (prop === 'borde') return [c.l + c.w / 2, c.t - 12 - v * 4];
    if (prop === 'relleno') return [c.l + v, c.t + c.h / 2];
    if (prop === 'texto') return [c.r + 18, c.t + c.h / 2 - (v - 11) * 2];
    if (prop === 'sombra') return [c.l + c.w / 2 + v.x * 2, c.b + 14 + v.y * 2];
  }

  // Valor nuevo a partir del valor al empezar y de cuánto se movió el mouse.
  function nuevoValor(prop, ini, dx, dy) {
    if (prop === 'radio') return limitar(ini + dx + dy, ...RANGO.radio);
    if (prop === 'borde') return limitar(ini - dy / 4, ...RANGO.borde);
    if (prop === 'relleno') return limitar(ini + dx, ...RANGO.relleno);
    if (prop === 'texto') return limitar(ini - dy / 2, ...RANGO.texto);
    if (prop === 'sombra') return { ...ini, x: limitar(ini.x + dx / 2, -20, 20), y: limitar(ini.y + dy / 2, 0, 40),
      // Si la sombra estaba apagada, al arrastrarla se prende con valores visibles.
      desenfoque: ini.desenfoque || 12, intensidad: ini.intensidad || 18 };
  }

  const texto = (prop, v) => prop === 'sombra' ? v.x + ' · ' + v.y + ' px' : v + ' px';

  function elegido() {
    const e = estado.elegido;
    return e ? document.querySelector(e.selector) : null;
  }

  function construir() {
    capa.replaceChildren();
    document.body.classList.toggle('ajustando', estado.activo);
    document.querySelectorAll('[data-ajustable]').forEach((n) => n.removeAttribute('data-ajustable'));
    document.querySelectorAll('[data-elegido]').forEach((n) => n.removeAttribute('data-elegido'));
    if (!estado.activo) return;
    for (const s of estado.selectores) {
      const n = document.querySelector(s.selector);
      if (n) n.setAttribute('data-ajustable', s.componente);
    }
    const el = elegido();
    if (!el) return;
    el.setAttribute('data-elegido', '');
    el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if ('relleno' in estado.elegido.valores) {
      const g = document.createElement('div');
      g.className = 'relleno-guia';
      capa.appendChild(g);
    }
    for (const prop of Object.keys(estado.elegido.valores)) {
      const m = document.createElement('button');
      m.type = 'button';
      m.className = 'manija';
      m.dataset.prop = prop;
      m.setAttribute('aria-label', NOMBRES[prop]);
      m.title = NOMBRES[prop] + ' (arrastrá)';
      if (prop === 'texto') m.textContent = 'A';
      m.addEventListener('pointerdown', empezar);
      capa.appendChild(m);
    }
    ubicar();
  }

  function ubicar() {
    const el = elegido();
    if (!el || !estado.activo) return;
    const c = caja(el);
    for (const m of capa.querySelectorAll('.manija')) {
      const [x, y] = posicion(m.dataset.prop, estado.elegido.valores[m.dataset.prop], c);
      m.style.left = x + 'px';
      m.style.top = y + 'px';
    }
    const g = capa.querySelector('.relleno-guia');
    if (g) {
      g.style.left = c.l + estado.elegido.valores.relleno + 'px';
      g.style.top = c.t + 'px';
      g.style.height = c.h + 'px';
    }
  }

  function empezar(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    const m = ev.currentTarget;
    const prop = m.dataset.prop;
    m.setPointerCapture(ev.pointerId);
    m.classList.add('activa');
    const burbuja = document.createElement('span');
    burbuja.className = 'manija-valor';
    m.appendChild(burbuja);
    const ini = estado.elegido.valores[prop];
    arrastre = { m, prop, ini, x0: ev.clientX, y0: ev.clientY, burbuja, componente: estado.elegido.componente };
    burbuja.textContent = texto(prop, ini);
    m.addEventListener('pointermove', mover);
    m.addEventListener('pointerup', terminar);
    m.addEventListener('pointercancel', terminar);
  }

  function mover(ev) {
    if (!arrastre) return;
    const v = nuevoValor(arrastre.prop, arrastre.ini, ev.clientX - arrastre.x0, ev.clientY - arrastre.y0);
    estado.elegido.valores[arrastre.prop] = v;
    arrastre.burbuja.textContent = texto(arrastre.prop, v);
    ubicar();
    parent.postMessage({ tipo: 'manija', componente: arrastre.componente, prop: arrastre.prop, valor: v, fin: false }, '*');
  }

  function terminar() {
    if (!arrastre) return;
    const { m, prop, componente, burbuja } = arrastre;
    burbuja.remove();
    m.classList.remove('activa');
    m.removeEventListener('pointermove', mover);
    m.removeEventListener('pointerup', terminar);
    m.removeEventListener('pointercancel', terminar);
    parent.postMessage({ tipo: 'manija', componente, prop, valor: estado.elegido.valores[prop], fin: true }, '*');
    arrastre = null;
  }

  // Con las flechas del teclado también se ajusta (de a 1).
  capa.addEventListener('keydown', (ev) => {
    const m = ev.target.closest && ev.target.closest('.manija');
    if (!m) return;
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    const prop = m.dataset.prop;
    const ini = estado.elegido.valores[prop];
    const escala = { radio: 0.5, borde: 4, relleno: 1, texto: 2, sombra: 2 }[prop];
    const v = nuevoValor(prop, ini, d[0] * escala, d[1] * escala);
    estado.elegido.valores[prop] = v;
    ubicar();
    parent.postMessage({ tipo: 'manija', componente: estado.elegido.componente, prop, valor: v, fin: true }, '*');
  });

  // Elegir un componente tocándolo (mientras se ajusta, los componentes no reaccionan como de costumbre).
  const ajustableDe = (n) => estado.activo && n instanceof Element ? n.closest('[data-ajustable]') : null;
  document.addEventListener('pointerdown', (ev) => { if (ajustableDe(ev.target)) ev.preventDefault(); }, true);
  document.addEventListener('click', (ev) => {
    const a = ajustableDe(ev.target);
    if (!a) return;
    ev.preventDefault();
    ev.stopPropagation();
    parent.postMessage({ tipo: 'elegir', componente: a.getAttribute('data-ajustable') }, '*');
  }, true);

  window.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.tipo === 'manijas') {
      // Solo se rearman las manijas si cambió qué se ajusta (así no se pierde el foco del teclado en cada cambio).
      const reconstruir = d.activo !== estado.activo || (estado.elegido && estado.elegido.componente) !== (d.elegido && d.elegido.componente);
      if (arrastre) {
        // En pleno arrastre manda el mouse: solo se actualiza lo demás.
        const propio = estado.elegido.valores[arrastre.prop];
        estado = d;
        if (estado.elegido) estado.elegido.valores[arrastre.prop] = propio;
      } else {
        estado = d;
      }
      if (reconstruir) construir();
      else ubicar();
    }
    // Cualquier cambio de tokens puede mover el componente: se reubican las manijas en el próximo cuadro.
    requestAnimationFrame(ubicar);
  });
  new ResizeObserver(() => ubicar()).observe(document.body);
  addEventListener('resize', ubicar);
})();
`;
