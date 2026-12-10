import { describe, expect, it } from 'vitest';
import {
  AJUSTABLES,
  aplicarAjuste,
  datosManijas,
  numeroActual,
  partesDeSombra,
  quitarPropio,
  sombraActual,
  valorActual,
} from '../src/compartido/manijas';
import { completarTema } from '../src/compartido/migrar';
import { crearTemaSemilla } from '../src/compartido/semilla';
import { validarTema } from '../src/compartido/tema';
import { generarCssTokens } from '../src/compartido/tokens';
import { CSS_COMPONENTES } from '../src/compartido/vitrina';

const semilla = () => crearTemaSemilla('Prueba', new Date('2026-12-10T12:00:00Z'));

describe('manijas', () => {
  it('cada ajuste de cada componente tiene su variable en la vitrina, con el valor del tema de respaldo', () => {
    for (const a of AJUSTABLES) {
      for (const [prop, global] of Object.entries(a.props)) {
        expect(CSS_COMPONENTES, `${a.componente}.${prop}`).toContain(`var(--${a.componente}-${prop}, var(--${global}))`);
      }
    }
  });

  it('cada token general que mueven las manijas existe en la semilla', () => {
    const t = semilla();
    for (const a of AJUSTABLES) for (const g of Object.values(a.props)) expect(t.semanticos[g], g).toBeDefined();
  });

  it('"todo el tema" cambia el general; "solo este" guarda un valor propio y no toca a los demás', () => {
    const t = semilla();
    const global = aplicarAjuste(t, 'tarjeta', 'radio', 20, 'tema');
    expect(global.semanticos['radio-contenedor']!.valor).toBe('20px');
    expect(numeroActual(global, 'modal', 'radio')).toBe(20);

    const propio = aplicarAjuste(t, 'tarjeta', 'radio', 30, 'componente');
    expect(propio.componentes.tarjeta!.radio!.valor).toBe('30px');
    expect(propio.semanticos['radio-contenedor']).toEqual(t.semanticos['radio-contenedor']);
    expect(numeroActual(propio, 'modal', 'radio')).toBe(6);
    expect(valorActual(propio, 'tarjeta', 'radio').propio).toBe(true);
    expect(generarCssTokens(propio)).toContain('--tarjeta-radio: 30px;');
    expect(validarTema(propio).ok).toBe(true);
  });

  it('cambiar en todo el tema saca el valor propio del componente que se está tocando', () => {
    const conPropio = aplicarAjuste(semilla(), 'tarjeta', 'radio', 30, 'componente');
    const t = aplicarAjuste(conPropio, 'tarjeta', 'radio', 10, 'tema');
    expect(t.componentes.tarjeta).toBeUndefined();
    expect(numeroActual(t, 'tarjeta', 'radio')).toBe(10);
  });

  it('"usar el del tema" borra el valor propio', () => {
    const t = quitarPropio(aplicarAjuste(semilla(), 'boton', 'borde', 3, 'componente'), 'boton', 'borde');
    expect(t.componentes.boton).toBeUndefined();
  });

  it('los valores se limitan a su rango (nada de radios negativos ni bordes enormes)', () => {
    const t = semilla();
    expect(numeroActual(aplicarAjuste(t, 'boton', 'radio', -5, 'tema'), 'boton', 'radio')).toBe(0);
    expect(numeroActual(aplicarAjuste(t, 'boton', 'borde', 99, 'tema'), 'boton', 'borde')).toBe(6);
    expect(numeroActual(aplicarAjuste(t, 'campo', 'texto', 2, 'componente'), 'campo', 'texto')).toBe(11);
  });

  it('el espacio interno sale de la densidad hasta que se toca (alias a espacio-5)', () => {
    const t = semilla();
    expect(numeroActual(t, 'tarjeta', 'relleno')).toBe(24);
    expect(numeroActual(aplicarAjuste(t, 'modal', 'relleno', 40, 'componente'), 'modal', 'relleno')).toBe(40);
  });

  it('sombra: se lee en partes, se arma con claro y oscuro, y apagada queda "none"', () => {
    expect(partesDeSombra('0 4px 12px oklch(22% 0.01 42 / 0.12), 0 1px 2px red')).toEqual({ x: 0, y: 4, desenfoque: 12, intensidad: 12 });
    expect(partesDeSombra('none')).toEqual({ x: 0, y: 0, desenfoque: 0, intensidad: 0 });
    const t = aplicarAjuste(semilla(), 'modal', 'sombra', { x: 3, y: 10, desenfoque: 30, intensidad: 20 }, 'componente');
    const token = t.componentes.modal!.sombra!;
    expect(token.valor).toMatch(/^3px 10px 30px oklch\(/);
    expect(token.oscuro).toBeDefined();
    expect(sombraActual(t, 'modal')).toEqual({ x: 3, y: 10, desenfoque: 30, intensidad: 20 });
    const apagada = aplicarAjuste(t, 'modal', 'sombra', { x: 0, y: 0, desenfoque: 0, intensidad: 0 }, 'componente');
    expect(apagada.componentes.modal!.sombra!.valor).toBe('none');
    expect(validarTema(t).ok).toBe(true);
  });

  it('un componente desconocido o una propiedad que no tiene no cambian nada', () => {
    const t = semilla();
    expect(aplicarAjuste(t, 'inexistente', 'radio', 4, 'tema')).toBe(t);
    expect(aplicarAjuste(t, 'aviso', 'relleno', 4, 'tema')).toBe(t);
    expect(datosManijas(t, 'inexistente')).toBeNull();
  });

  it('un tema guardado antes de esta etapa recibe relleno-contenedor al abrirse', () => {
    const viejo = semilla();
    delete viejo.semanticos['relleno-contenedor'];
    expect(completarTema(viejo).semanticos['relleno-contenedor']!.valor).toBe('{semanticos.espacio-5}');
  });
});
