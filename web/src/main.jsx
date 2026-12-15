import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/telas.css';
import './estilos/formulario.css';
import App from './App.jsx';

function iniciar() {
  createRoot(document.getElementById('raiz')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

iniciar();
