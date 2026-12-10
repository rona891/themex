import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { generarCssTokens } from '../compartido/tokens';
import { crearTemaSemilla } from '../compartido/semilla';
import { App } from './App';
import './estilos.css';

// La propia themex se viste con su tema semilla (dogfooding). Cuando se diseñe el tema de themex en themex,
// se reemplaza acá.
const tokensApp = document.createElement('style');
tokensApp.id = 'tokens-themex';
tokensApp.textContent = generarCssTokens(crearTemaSemilla('themex'));
document.head.prepend(tokensApp);

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
