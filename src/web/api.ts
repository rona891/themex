import type { Tema } from '../compartido/tema';
import type { ResumenTema } from '../servidor/almacen';

export class ErrorApi extends Error {
  constructor(
    message: string,
    readonly detalles: string[] = [],
  ) {
    super(message);
  }
}

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${ruta}`, { ...opciones, headers: { 'Content-Type': 'application/json', ...opciones.headers } });
  } catch {
    throw new ErrorApi('No hay conexión con themex. ¿Se cerró la ventana del servidor?');
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErrorApi(datos.error ?? 'Algo falló', datos.detalles ?? []);
  return datos as T;
}

export const api = {
  listar: () => pedir<{ temas: ResumenTema[]; danados: string[] }>('/temas'),
  leer: (id: string) => pedir<Tema>(`/temas/${encodeURIComponent(id)}`),
  crear: (nombre: string) => pedir<Tema>('/temas', { method: 'POST', body: JSON.stringify({ nombre }) }),
  guardar: (tema: Tema) => pedir<Tema>(`/temas/${encodeURIComponent(tema.id)}`, { method: 'PUT', body: JSON.stringify(tema) }),
  duplicar: (id: string) => pedir<Tema>(`/temas/${encodeURIComponent(id)}/duplicar`, { method: 'POST', body: '{}' }),
  papelera: (id: string) => pedir<{ ok: true }>(`/temas/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
