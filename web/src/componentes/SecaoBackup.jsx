import { useState } from 'react';
import './SecaoBackup.css';

const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;
const formatarDia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

// Seção "Backup" de Ajustes. Os dados só existem neste iPhone: o arquivo é a cópia de segurança.
// etapa: null | 'exportar' (frase) | 'salvar' (arquivo pronto) | 'importar'
export function SecaoBackup({ ultimoBackup, protegido, aoGerarArquivo, aoSalvarArquivo, aoRestaurar }) {
  const [etapa, setEtapa] = useState(null);
  const [frase, setFrase] = useState('');
  const [repeticao, setRepeticao] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const atrasado = !ultimoBackup || Date.now() - Date.parse(ultimoBackup) > TRINTA_DIAS_MS;

  function abrir(proxima) {
    setEtapa(proxima); setFrase(''); setRepeticao(''); setArquivo(null); setConfirmar(false); setErro('');
  }

  async function executar(acao) {
    setErro(''); setOcupado(true);
    try { await acao(); } catch (falha) { setErro(falha.message); } finally { setOcupado(false); }
  }

  function gerar(evento) {
    evento.preventDefault();
    if (frase.length < 8) return setErro('Use uma frase-senha com pelo menos 8 caracteres.');
    if (frase !== repeticao) return setErro('As duas frases não são iguais.');
    executar(async () => { setArquivo(await aoGerarArquivo(frase)); setEtapa('salvar'); });
  }

  function restaurar(evento) {
    evento.preventDefault();
    if (!arquivo) return setErro('Escolha o arquivo de backup.');
    if (!frase) return setErro('Digite a frase-senha do backup.');
    if (!confirmar) return setConfirmar(true); // segundo toque confirma
    executar(() => aoRestaurar(arquivo, frase));
  }

  return (
    <section className="secao-backup">
      <h2 className="rotulo">Backup</h2>
      <p className={atrasado ? 'secao-backup__estado secao-backup__estado--alerta' : 'secao-backup__estado'}>
        {ultimoBackup ? `Último backup: ${formatarDia(ultimoBackup)}.` : 'Nenhum backup feito ainda.'}
        {atrasado && ' Os dados só existem neste iPhone — faça um backup.'}
      </p>

      {etapa === null && (
        <div className="cartao">
          <button type="button" className="linha-opcao" onClick={() => abrir('exportar')}>Fazer backup</button>
          <button type="button" className="linha-opcao" onClick={() => abrir('importar')}>Restaurar backup</button>
        </div>
      )}

      {etapa === 'exportar' && (
        <form className="cartao secao-backup__form" onSubmit={gerar} noValidate>
          <p className="ajuda">O arquivo leva suas senhas e fica protegido por esta frase. Sem ela, não há como abrir.</p>
          <label htmlFor="frase-backup">Frase-senha</label>
          <input id="frase-backup" name="frase" type="password" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="new-password" value={frase} onChange={(e) => setFrase(e.target.value)} autoFocus />
          <label htmlFor="frase-backup-repetida">Repita a frase</label>
          <input id="frase-backup-repetida" name="frase-repetida" type="password" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="new-password" value={repeticao} onChange={(e) => setRepeticao(e.target.value)} />
          <div className="secao-backup__acoes">
            <button type="button" className="secao-backup__secundario" onClick={() => abrir(null)}>Cancelar</button>
            <button type="submit" className="secao-backup__principal" disabled={ocupado}>{ocupado ? 'Preparando…' : 'Criar arquivo'}</button>
          </div>
        </form>
      )}

      {etapa === 'salvar' && (
        <div className="cartao secao-backup__form">
          <p className="ajuda">Arquivo pronto. Toque em Salvar e escolha “Salvar em Arquivos” (de preferência no iCloud Drive).</p>
          <div className="secao-backup__acoes">
            <button type="button" className="secao-backup__secundario" onClick={() => abrir(null)}>Fechar</button>
            <button type="button" className="secao-backup__principal" disabled={ocupado}
              onClick={() => executar(async () => { if (await aoSalvarArquivo(arquivo)) abrir(null); })}>Salvar</button>
          </div>
        </div>
      )}

      {etapa === 'importar' && (
        <form className="cartao secao-backup__form" onSubmit={restaurar} noValidate>
          <label htmlFor="arquivo-backup">Arquivo de backup</label>
          <input id="arquivo-backup" name="arquivo" type="file" accept=".json,application/json"
            onChange={(e) => { setArquivo(e.target.files[0] ?? null); setConfirmar(false); }} />
          <label htmlFor="frase-restaurar">Frase-senha</label>
          <input id="frase-restaurar" name="frase" type="password" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" value={frase}
            onChange={(e) => { setFrase(e.target.value); setConfirmar(false); }} />
          {confirmar && <p className="ajuda secao-backup__perigo">Tudo o que está neste iPhone será trocado pelo conteúdo do backup. Toque de novo para confirmar.</p>}
          <div className="secao-backup__acoes">
            <button type="button" className="secao-backup__secundario" onClick={() => abrir(null)}>Cancelar</button>
            <button type="submit" className="secao-backup__principal secao-backup__principal--perigo" disabled={ocupado}>
              {ocupado ? 'Restaurando…' : confirmar ? 'Confirmar' : 'Restaurar'}
            </button>
          </div>
        </form>
      )}

      {erro && <p role="alert" aria-live="polite" className="secao-backup__erro">{erro}</p>}
      {protegido === false && (
        <p className="ajuda">O iPhone pode apagar os dados do app se faltar espaço. Instale pela Tela de Início e mantenha backups.</p>
      )}
    </section>
  );
}
