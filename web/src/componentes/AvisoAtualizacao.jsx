import { useState } from 'react';
import './AvisoAtualizacao.css';

// Faixa discreta no topo quando há versão nova. Os dados não são tocados pela atualização.
export function AvisoAtualizacao({ aoAtualizar }) {
  const [atualizando, setAtualizando] = useState(false);

  return (
    <div className="aviso-atualizacao" role="status">
      <span>Nova versão disponível.</span>
      <button type="button" disabled={atualizando} onClick={() => { setAtualizando(true); aoAtualizar(); }}>
        {atualizando ? 'Atualizando…' : 'Atualizar'}
      </button>
    </div>
  );
}
