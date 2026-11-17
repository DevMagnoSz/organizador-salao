import { SecaoBackup } from '../componentes/SecaoBackup.jsx';
import './TelaAjustes.css';

// No iPhone, `navigator.standalone` diz se o app abriu pela Tela de Início.
const abertoComoApp = () =>
  navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

// backup: { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar } (hooks/useBackup.js)
export function TelaAjustes({ backup }) {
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
