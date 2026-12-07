import { useState } from 'react';
import { SecaoBackup } from '../../componentes/SecaoBackup.jsx';
import './TelaAjustes.css';

// No iPhone, `navigator.standalone` diz se o app abriu pela Tela de Início.
const abertoComoApp = () =>
  navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

const megabytes = (bytes) => (bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// backup: { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar } (hooks/useBackup.js)
// bloqueio: hooks/useBloqueioSenhas.js
// armazenamento: null (carregando) ou { contagem: { atividades, senhas, gastos }, bytes: number|null }
export function TelaAjustes({ backup, bloqueio, armazenamento }) {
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

      {armazenamento && (
        <section>
          <h2 className="rotulo">Armazenamento</h2>
          <div className="cartao">
            {[['Atividades', armazenamento.contagem.atividades], ['Senhas', armazenamento.contagem.senhas], ['Gastos', armazenamento.contagem.gastos]]
              .map(([nome, quantidade]) => (
                <div className="linha-medida" key={nome}>
                  <span>{nome}</span>
                  <span className="linha-medida__numero">{quantidade}</span>
                </div>
              ))}
          </div>
          {armazenamento.bytes != null && (
            <p className="ajuda">Espaço usado: {megabytes(armazenamento.bytes)} MB</p>
          )}
        </section>
      )}
    </main>
  );
}
