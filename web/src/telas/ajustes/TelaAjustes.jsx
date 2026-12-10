import { SecaoBackup } from '../../componentes/SecaoBackup.jsx';
import './TelaAjustes.css';

// No iPhone, `navigator.standalone` diz se o app abriu pela Tela de Início.
const abertoComoApp = () =>
  navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

const android = /Android/i.test(navigator.userAgent);

const megabytes = (bytes) => (bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const SECOES = [['Serviços', 'servicos'], ['Pacotes', 'pacotes'], ['Horário de atendimento', 'expediente'], ['Folgas e bloqueios', 'folgas']];
const CONTAGENS = [['Clientes', 'clientes'], ['Agendamentos', 'agendamentos'], ['Serviços', 'servicos'], ['Pacotes', 'pacotes'], ['Gastos', 'gastos']];

// backup: { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar } (hooks/useBackup.js)
// armazenamento: null (carregando) ou { contagem: { clientes, agendamentos, servicos, pacotes, gastos }, bytes: number|null }
// aoAbrir(secao): 'servicos' | 'pacotes' | 'expediente' | 'folgas'
export function TelaAjustes({ backup, armazenamento, aoAbrir }) {
  return (
    <main className="tela-ajustes">
      <h1>Ajustes</h1>

      <section>
        <div className="cartao-lista">
          {SECOES.map(([rotulo, secao]) => (
            <button key={secao} type="button" className="linha" onClick={() => aoAbrir(secao)}>
              <span className="linha__principal">{rotulo}</span>
              <span className="linha__valor" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </section>

      {!abertoComoApp() && (
        <section>
          <h2 className="rotulo">{android ? 'Instalar no celular' : 'Instalar no iPhone'}</h2>
          <p className="ajuda">
            {android
              ? 'No Chrome, toque em ⋮ e depois em “Instalar app” (ou “Adicionar à tela inicial”).'
              : 'No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.'}
            {' '}A agenda abre em tela cheia, como um app.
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

      {armazenamento && (
        <section>
          <h2 className="rotulo">Armazenamento</h2>
          <div className="cartao">
            {CONTAGENS.map(([nome, chave]) => (
              <div className="linha-medida" key={chave}>
                <span>{nome}</span>
                <span className="linha-medida__numero">{armazenamento.contagem[chave] ?? 0}</span>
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
