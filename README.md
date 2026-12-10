# themex

Diseñá el tema visual completo de tu app (colores, tipografía, formas, sombras, movimiento y componentes), paso a paso, y exportalo en un paquete que le enseña a tu IA de programación a respetarlo en todo el proyecto.

> En desarrollo. Todavía no hay una versión para usar.

## Correrlo en tu PC
Requiere Node 22 o más.

```
npm install
npm run dev        # http://127.0.0.1:8795
```

## Tests
```
npm test                 # lógica (Vitest)
npm run test:e2e         # en el navegador (Playwright); la primera vez: npx playwright install chromium
```

## Licencias de terceros
- Fuentes: [Fontsource](https://fontsource.org), todas con licencia **SIL Open Font License 1.1** (OFL-1.1). Se instalan
  con `npm install` y themex las sirve desde la propia PC (`/fuentes/`); un test verifica que todas sean OFL-1.1.
- Color: [culori](https://culorijs.org) (MIT).
