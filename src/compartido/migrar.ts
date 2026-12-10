/**
 * Completa un tema con lo que se fue sumando en versiones nuevas de themex (por ejemplo `peso-titulos` o
 * `acento-hover`), sin tocar nada de lo que el usuario ya tiene. Si un valor nuevo apunta a un primitivo que
 * el tema no tiene, se trae también ese primitivo de la semilla.
 */
import { ALIAS, type Tema } from './tema';
import { crearTemaSemilla } from './semilla';

export function completarTema(tema: Tema): Tema {
  const semilla = crearTemaSemilla('semilla', new Date(0));
  const primitivos = { ...tema.primitivos };
  const semanticos = { ...tema.semanticos };
  let cambio = false;

  const traerPrimitivo = (valor: string | undefined) => {
    const m = valor ? ALIAS.exec(valor) : null;
    if (m && m[1] === 'primitivos' && !primitivos[m[2]!] && semilla.primitivos[m[2]!]) {
      primitivos[m[2]!] = semilla.primitivos[m[2]!]!;
    }
  };

  for (const [nombre, token] of Object.entries(semilla.semanticos)) {
    if (Object.hasOwn(semanticos, nombre)) continue;
    semanticos[nombre] = token;
    traerPrimitivo(token.valor);
    traerPrimitivo(token.oscuro);
    cambio = true;
  }
  return cambio ? { ...tema, primitivos, semanticos } : tema;
}
