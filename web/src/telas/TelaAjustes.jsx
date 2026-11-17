import { useState } from 'react';
import { SecaoBackup } from '../componentes/SecaoBackup.jsx';
import './TelaAjustes.css';

// No iPhone, `navigator.standalone` diz se o app abriu pela Tela de Início.
const abertoComoApp = () =>
  navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

// backup: { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar } (hooks/useBackup.js)
// bloqueio: hooks/useBloqueioSenhas.js
export function TelaAjustes({ backup, bloqueio }) {
  const [erroFaceId, setErroFaceId] = useState('');
  const ativarFaceId = () => {
    setErroFaceId('');
    bloqueio.ativarFaceId().catch(() => setErroFaceId('Não foi possível ativar o Face ID.'));
  };

  return (
    <main className="tela-ajustes">
      <h1>Ajustes</h1>

      {!abertoComoApp() && (
        <section>
          <h2 className="rotulo">Instalar no iPhone</h2>
          <p className="ajuda">
            No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”. A agenda abre em tela cheia, como um app.
          </p>
        </section>
      )}

      {bloqueio.configurado && bloqueio.faceIdDisponivel && (
        <section>
          <h2 className="rotulo">Senhas</h2>
          <div className="cartao">
            {bloqueio.faceIdAtivo
              ? <button type="button" className="linha-opcao" onClick={bloqueio.desativarFaceId}>Desativar Face ID</button>
              : <button type="button" className="linha-opcao" onClick={ativarFaceId}>Ativar Face ID</button>}
          </div>
          <p className="ajuda">{erroFaceId || 'Abre a aba Senhas com o rosto, sem digitar o código.'}</p>
        </section>
      )}

      <SecaoBackup
        ultimoBackup={backup.ultimoBackup}
        protegido={backup.protegido}
        aoGerarArquivo={backup.gerarArquivo}
        aoSalvarArquivo={backup.salvarArquivo}
        aoRestaurar={backup.restaurar}
      />
    </main>
  );
}
