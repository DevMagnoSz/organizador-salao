import { useEffect, useState } from 'react';
import { descreverProblemas } from '../../dominio/segurancaSenhas.js';
import { IconeCredencial } from '../../componentes/senhas/IconeCredencial.jsx';
import { CodigoVerificacao } from '../../componentes/senhas/CodigoVerificacao.jsx';
import './TelaDetalheSenha.css';

const TEMPO_CONFIRMACAO_MS = 4000;

const enderecoDoSite = (site) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);

function Linha({ rotulo, children }) {
  return (
    <li className="detalhe-senha__linha">
      <span className="detalhe-senha__rotulo">{rotulo}</span>
      {children}
    </li>
  );
}

// problema: motivos de segurança da credencial (array) ou undefined.
// aoCopiar(texto, mensagem); aoVoltar volta para a tela anterior.
export function TelaDetalheSenha({
  credencial, nomeVoltar, nomeGrupo, problema, aoVoltar, aoEditar, aoCopiar, aoApagar, aoApagarDeVez, aoRecuperar,
}) {
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [confirmando, setConfirmando] = useState(null); // null | 'apagar' | 'apagarDeVez'
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const apagada = Boolean(credencial.deleted_at);
  const wifi = credencial.tipo === 'wifi';
  const conta = credencial.tipo === 'conta';
  const nota = credencial.tipo === 'nota';

  useEffect(() => {
    if (!confirmando) return;
    const temporizador = setTimeout(() => setConfirmando(null), TEMPO_CONFIRMACAO_MS);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function executar(acao) {
    setErro('');
    setEnviando(true);
    try {
      await acao();
      aoVoltar();
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  function confirmar(qual, acao) {
    if (confirmando !== qual) return setConfirmando(qual);
    executar(acao);
  }

  const valorCopiavel = (texto, mensagem) => (
    <button type="button" className="detalhe-senha__valor" onClick={() => aoCopiar(texto, mensagem)}>{texto}</button>
  );

  return (
    <div className="detalhe-senha">
      <header className="detalhe-senha__barra">
        <button type="button" className="detalhe-senha__texto-barra" onClick={aoVoltar} aria-label={`Voltar para ${nomeVoltar}`}>
          <span aria-hidden="true">‹ </span>{nomeVoltar}
        </button>
        {!apagada && (
          <button type="button" className="detalhe-senha__texto-barra" onClick={() => aoEditar(credencial)}>Editar</button>
        )}
      </header>

      <div className="detalhe-senha__corpo">
        <div className="detalhe-senha__cabecalho">
          <IconeCredencial credencial={credencial} grande />
          <h1 className="detalhe-senha__titulo">{credencial.titulo}</h1>
        </div>

        {problema && (
          <div className="detalhe-senha__aviso">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l7 3v5.5c0 4.3-3 7.7-7 9.5-4-1.8-7-5.2-7-9.5V6z" />
              <path d="M12 8.5v4M12 16h.01" />
            </svg>
            <p>
              <strong>{descreverProblemas(problema)}</strong>
              <span>Troque esta senha no site.</span>
            </p>
          </div>
        )}

        <ul className="detalhe-senha__cartao">
          {wifi && <Linha rotulo="Rede">{valorCopiavel(credencial.titulo, 'Rede copiada')}</Linha>}
          {conta && credencial.usuario && (
            <Linha rotulo="Usuário">{valorCopiavel(credencial.usuario, 'Usuário copiado')}</Linha>
          )}
          {!nota && credencial.senha && (
            <Linha rotulo="Senha">
              <div className="detalhe-senha__senha">
                <button type="button" className="detalhe-senha__valor"
                  onClick={() => aoCopiar(credencial.senha, 'Senha copiada')}>
                  {senhaVisivel ? credencial.senha : '••••••••'}
                </button>
                <button type="button" className="detalhe-senha__olho" aria-pressed={senhaVisivel}
                  aria-label={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setSenhaVisivel(!senhaVisivel)}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    {senhaVisivel && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              </div>
            </Linha>
          )}
          {conta && credencial.segredo_2fa && (
            <Linha rotulo="Código de verificação">
              <CodigoVerificacao segredo={credencial.segredo_2fa}
                aoCopiar={(codigo) => aoCopiar(codigo, 'Código copiado')} />
            </Linha>
          )}
          {conta && credencial.site && (
            <Linha rotulo="Site">
              <a className="detalhe-senha__valor detalhe-senha__link" href={enderecoDoSite(credencial.site)}
                target="_blank" rel="noopener noreferrer">{credencial.site}</a>
            </Linha>
          )}
          {nomeGrupo && <Linha rotulo="Grupo"><span className="detalhe-senha__valor">{nomeGrupo}</span></Linha>}
          {credencial.notas && (
            <Linha rotulo="Notas">
              {nota ? (
                <button type="button" className="detalhe-senha__valor detalhe-senha__notas"
                  onClick={() => aoCopiar(credencial.notas, 'Notas copiadas')}>{credencial.notas}</button>
              ) : (
                <p className="detalhe-senha__notas">{credencial.notas}</p>
              )}
            </Linha>
          )}
        </ul>

        {erro && <p role="alert" className="detalhe-senha__erro">{erro}</p>}

        <div className="detalhe-senha__acoes">
          {apagada ? (
            <>
              <button type="button" className="detalhe-senha__acao" disabled={enviando}
                onClick={() => executar(() => aoRecuperar(credencial))}>Recuperar</button>
              <button type="button" className="detalhe-senha__acao detalhe-senha__acao--perigo" disabled={enviando}
                onClick={() => confirmar('apagarDeVez', () => aoApagarDeVez(credencial.id))}>
                {confirmando === 'apagarDeVez' ? 'Toque de novo para apagar' : 'Apagar agora'}
              </button>
            </>
          ) : (
            <button type="button" className="detalhe-senha__acao detalhe-senha__acao--perigo" disabled={enviando}
              onClick={() => confirmar('apagar', () => aoApagar(credencial.id))}>
              {confirmando === 'apagar' ? 'Toque de novo para apagar' : 'Apagar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
