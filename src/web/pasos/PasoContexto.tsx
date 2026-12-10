import { aHex, leerColor } from '../../compartido/color';
import { aplicarPaleta } from '../../compartido/aplicar';
import { aplicarDensidad, type Densidad } from '../../compartido/densidad';
import type { Tema } from '../../compartido/tema';
import { aCss } from '../../compartido/color';
import { Pregunta, type PropsPaso } from './comun';

export function PasoContexto({ tema, cambiar }: PropsPaso) {
  const ctx = tema.asistente.contexto;
  const conContexto = (cambios: Partial<Tema['asistente']['contexto']>): Tema => ({
    ...tema,
    asistente: { ...tema.asistente, contexto: { ...ctx, ...cambios } },
  });

  const ponerColorMarca = (hex: string) => {
    const color = leerColor(hex);
    if (!color) return;
    const t = conContexto({ colorMarca: color });
    cambiar(aplicarPaleta(t, { acento: color, neutro: t.asistente.paleta?.neutro ?? 'neutro' }), 'color-marca');
  };

  return (
    <div className="paso">
      <Pregunta
        titulo="¿Para qué es?"
        nombre="uso"
        valor={ctx.uso ?? 'no-se'}
        alElegir={(uso) => cambiar(conContexto({ uso }))}
        opciones={[
          { valor: 'trabajo', texto: 'Una app para trabajar', detalle: 'Se usa seguido, muchas horas' },
          { valor: 'presentar', texto: 'Una página para mostrar o vender', detalle: 'Se mira un rato y tiene que impactar' },
          { valor: 'ambos', texto: 'Las dos cosas' },
          { valor: 'no-se', texto: 'Todavía no sé' },
        ]}
      />
      <Pregunta
        titulo="¿Dónde se va a usar más?"
        nombre="pantalla"
        valor={ctx.pantalla ?? 'ambos'}
        alElegir={(pantalla) => cambiar(conContexto({ pantalla }))}
        opciones={[
          { valor: 'pc', texto: 'En la computadora' },
          { valor: 'celular', texto: 'En el celular' },
          { valor: 'ambos', texto: 'En los dos' },
        ]}
      />
      <Pregunta
        titulo="¿Cuánta información muestra a la vez?"
        nombre="densidad"
        valor={ctx.densidad ?? 'normal'}
        alElegir={(d: Densidad) => cambiar(aplicarDensidad(tema, d))}
        opciones={[
          { valor: 'aireada', texto: 'Poca, con mucho aire' },
          { valor: 'normal', texto: 'Lo normal' },
          { valor: 'densa', texto: 'Mucha: tablas y listas largas' },
        ]}
      />
      <Pregunta
        titulo="¿Ya tenés un color de marca?"
        nombre="marca"
        valor={ctx.colorMarca ? 'si' : 'no'}
        alElegir={(v) => {
          if (v === 'no') cambiar(conContexto({ colorMarca: undefined }));
          else ponerColorMarca(aHex(aCss(tema.asistente.paleta?.acento ?? { l: 0.52, c: 0.15, h: 42 })));
        }}
        opciones={[
          { valor: 'no', texto: 'No, quiero elegirlo' },
          { valor: 'si', texto: 'Sí, tengo uno' },
        ]}
        extra={
          ctx.colorMarca && (
            <label className="color-marca">
              <input type="color" value={aHex(aCss(ctx.colorMarca))} onChange={(e) => ponerColorMarca(e.target.value)} />
              <span>Tocá el cuadrado para elegir tu color</span>
            </label>
          )
        }
      />
    </div>
  );
}
