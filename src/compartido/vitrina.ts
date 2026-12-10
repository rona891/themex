/**
 * La vitrina: HTML + CSS puro de los componentes del tema. La usan la vista previa de la app (dentro de un iframe)
 * y el export (`componentes.html`). Todo valor sale de una variable del tema: acá no hay ni un color escrito a mano.
 */

/** Estilos de los componentes. Solo usan variables del tema. */
export const CSS_COMPONENTES = `
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0; background: var(--fondo); color: var(--texto);
  font-family: var(--fuente-texto); font-size: var(--texto-normal); line-height: 1.5;
}
h1, h2, h3 { font-family: var(--fuente-titulos); font-weight: var(--peso-titulos); line-height: 1.2; margin: 0; }

.boton {
  display: inline-flex; align-items: center; gap: var(--espacio-2);
  padding: var(--espacio-2) var(--espacio-4); min-height: 36px;
  font: inherit; font-size: var(--boton-texto, var(--texto-normal)); font-weight: var(--peso-fuerte); cursor: pointer;
  border-radius: var(--boton-radio, var(--radio-control)); border: var(--boton-borde, var(--borde-grosor)) solid var(--borde-fuerte);
  background: var(--superficie-elevada); color: var(--texto);
  transition: background var(--duracion-rapida) var(--curva-salida), border-color var(--duracion-rapida) var(--curva-salida);
}
.boton:hover { background: var(--superficie-hundida); }
.boton:focus-visible { outline: 2px solid var(--foco); outline-offset: 2px; }
.boton[disabled] { opacity: .5; cursor: not-allowed; }
.boton.principal { background: var(--acento); border-color: var(--acento); color: var(--acento-texto); }
.boton.principal:hover { background: var(--acento-hover); border-color: var(--acento-hover); }
.boton.peligro { color: var(--peligro); border-color: var(--peligro); }

.campo { display: grid; gap: var(--espacio-1); }
.campo label { font-size: var(--texto-chico); color: var(--texto-suave); }
.entrada {
  font: inherit; font-size: var(--campo-texto, var(--texto-normal)); color: var(--texto); background: var(--superficie-elevada);
  padding: var(--espacio-2) var(--espacio-3); min-height: 36px;
  border: var(--campo-borde, var(--borde-grosor)) solid var(--borde); border-radius: var(--campo-radio, var(--radio-control));
}
.entrada:focus { outline: 2px solid var(--foco); outline-offset: 0; border-color: var(--foco); }
.entrada[aria-invalid="true"] { border-color: var(--peligro); }
.campo .error { font-size: var(--texto-chico); color: var(--peligro); }

.tarjeta {
  background: var(--superficie); border: var(--tarjeta-borde, var(--borde-grosor)) solid var(--borde);
  border-radius: var(--tarjeta-radio, var(--radio-contenedor)); padding: var(--tarjeta-relleno, var(--relleno-contenedor));
  box-shadow: var(--tarjeta-sombra, var(--sombra-1));
}

.modal {
  background: var(--superficie-elevada); border: var(--modal-borde, var(--borde-grosor)) solid var(--borde);
  border-radius: var(--modal-radio, var(--radio-contenedor)); box-shadow: var(--modal-sombra, var(--sombra-3));
  padding: var(--modal-relleno, var(--relleno-contenedor)); display: grid; gap: var(--espacio-4); max-width: 420px;
}
.modal .acciones { display: flex; gap: var(--espacio-2); }

.tabla { width: 100%; border-collapse: collapse; font-size: var(--texto-chico); }
.tabla th { text-align: left; color: var(--texto-suave); font-weight: var(--peso-fuerte); padding: var(--espacio-2) var(--espacio-3); border-bottom: var(--borde-grosor) solid var(--borde-fuerte); }
.tabla td { padding: var(--espacio-2) var(--espacio-3); border-bottom: var(--borde-grosor) solid var(--borde); }
.tabla td.numero { text-align: right; font-family: var(--fuente-numeros); font-variant-numeric: tabular-nums; }

.aviso-toast {
  display: flex; gap: var(--espacio-3); align-items: center; padding: var(--espacio-3) var(--espacio-4);
  background: var(--superficie-elevada); border: var(--borde-grosor) solid var(--borde);
  border-left: 3px solid var(--exito); border-radius: var(--aviso-radio, var(--radio-control)); box-shadow: var(--aviso-sombra, var(--sombra-2));
}

/* Movimiento: el panel entra con la duración y la curva del tema. */
.mov-escenario { overflow: hidden; padding: var(--espacio-2); }
.mov-panel {
  transition: transform var(--duracion-normal) var(--curva-salida), opacity var(--duracion-normal) var(--curva-salida);
  transform: translateY(16px); opacity: 0;
}
.mov-escenario.activo .mov-panel { transform: none; opacity: 1; }
.mov-escenario .boton { transition-duration: var(--duracion-rapida); }

@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }
`;

/** Estilos SOLO de la página de la vitrina (grilla, títulos de sección). */
const CSS_PAGINA_VITRINA = `
.vitrina { padding: var(--espacio-6); display: grid; gap: var(--espacio-6); max-width: 1100px; margin: 0 auto; }
.vitrina section { display: grid; gap: var(--espacio-3); }
.vitrina h2 { font-size: var(--texto-grande); }
.vitrina .fila { display: flex; flex-wrap: wrap; gap: var(--espacio-3); align-items: flex-start; }
.vitrina .muestra { color: var(--texto-suave); font-size: var(--texto-chico); }
`;

/** El contenido de la vitrina (sin <html>). Cada sección tiene data-componente para ubicarla. */
export const HTML_VITRINA = `
<main class="vitrina">
  <section data-componente="boton">
    <h2>Botones</h2>
    <div class="fila">
      <button class="boton principal">Guardar</button>
      <button class="boton">Cancelar</button>
      <button class="boton peligro">Eliminar</button>
      <button class="boton" disabled>Deshabilitado</button>
    </div>
  </section>

  <section data-componente="campo">
    <h2>Campos</h2>
    <div class="fila">
      <div class="campo"><label for="v-nombre">Nombre</label><input id="v-nombre" class="entrada" value="Depósito central"></div>
      <div class="campo"><label for="v-cant">Cantidad</label><input id="v-cant" class="entrada" aria-invalid="true" value="-3"><span class="error">Tiene que ser 0 o más</span></div>
    </div>
  </section>

  <section data-componente="tarjeta">
    <h2>Tarjeta</h2>
    <div class="tarjeta">
      <h3>Pedidos de hoy</h3>
      <p class="muestra">Actualizado hace 2 minutos</p>
      <p>14 pedidos, 3 para revisar.</p>
    </div>
  </section>

  <section data-componente="tabla">
    <h2>Tabla</h2>
    <div class="tarjeta">
      <table class="tabla">
        <thead><tr><th>Producto</th><th>Estado</th><th style="text-align:right">Precio</th></tr></thead>
        <tbody>
          <tr><td>Yerba 1 kg</td><td>Activo</td><td class="numero">4.250,00</td></tr>
          <tr><td>Aceite 900 ml</td><td>Sin stock</td><td class="numero">2.899,99</td></tr>
          <tr><td>Fideos 500 g</td><td>Activo</td><td class="numero">1.120,50</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section data-componente="modal">
    <h2>Modal</h2>
    <div class="modal" role="dialog" aria-label="Ejemplo de modal">
      <h3>¿Descartar los cambios?</h3>
      <p>Los cambios que no guardaste se pierden.</p>
      <div class="acciones"><button class="boton principal">Descartar</button><button class="boton">Seguir editando</button></div>
    </div>
  </section>

  <section data-componente="movimiento">
    <h2>Movimiento</h2>
    <div class="mov-escenario activo">
      <div class="tarjeta mov-panel"><h3>Panel que aparece</h3><p class="muestra">Así entran los menús, avisos y ventanas.</p></div>
    </div>
  </section>

  <section data-componente="aviso">
    <h2>Aviso</h2>
    <div class="aviso-toast" role="status">Guardado. <button class="boton">Deshacer</button></div>
  </section>
</main>`;

/** Documento completo de la vitrina, con el CSS de tokens que se le pase. */
export function documentoVitrina(
  cssTokens: string,
  opciones: { modo?: 'claro' | 'oscuro'; script?: string; hojaFuentes?: string } = {},
): string {
  const modo = opciones.modo ? ` data-modo="${opciones.modo}"` : '';
  return `<!DOCTYPE html>
<html lang="es"${modo}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vitrina del tema</title>
${opciones.hojaFuentes ? `<link rel="stylesheet" href="${opciones.hojaFuentes}">` : ''}
<style id="tokens">${cssTokens}</style>
<style>${CSS_COMPONENTES}${CSS_PAGINA_VITRINA}</style>
</head>
<body>${HTML_VITRINA}${opciones.script ? `<script>${opciones.script}</script>` : ''}</body>
</html>`;
}
