import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/telas.css';
import './estilos/formulario.css';
import App from './App.jsx';

async function iniciar() {
  // Só em desenvolvimento: ?mock cria gastos fictícios, ?mock=limpar apaga (some do build).
  const mock = new URLSearchParams(location.search).get('mock');
  if (import.meta.env.DEV && mock !== null) {
    const { simularFinancas } = await import('./dev/simularFinancas.js');
    await simularFinancas(mock === 'limpar');
    history.replaceState(null, '', location.pathname);
  }
  createRoot(document.getElementById('raiz')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

iniciar();
