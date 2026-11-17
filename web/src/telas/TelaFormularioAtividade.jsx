import { useEffect, useState } from 'react';
import { CORES } from '../dominio/coresAtividade.js';
import { deCampoDataHora, fimAoMudarInicio, paraCampoDataHora, sugerirInicio } from '../dominio/datas.js';
import './TelaFormularioAtividade.css';

const TEMPO_CONFIRMACAO_MS = 4000;

function validar({ titulo, inicio, fim }) {
  if (!titulo.trim()) return 'Informe o título.';
  if (fim && !inicio) return 'Informe o início antes do fim.';
  if (fim && deCampoDataHora(fim) < deCampoDataHora(inicio)) return 'O fim precisa ser depois do início.';
  return '';
}

// Só em nova (atividade = null), opcionais: dataInicial = dia escolhido no calendário (sugere o início);
// modelo = atividade de base para preencher os campos (Duplicar).
export function TelaFormularioAtividade({ atividade, dataInicial = null, modelo = null, agora = new Date(), aoSalvar, aoExcluir, aoCancelar }) {
  const edicao = atividade !== null;
  const base = atividade ?? modelo;
  const [titulo, setTitulo] = useState(base?.titulo ?? '');
  const [inicio, setInicio] = useState(() => {
    if (base) return paraCampoDataHora(base.inicio);
    return dataInicial ? paraCampoDataHora(sugerirInicio(dataInicial, agora).toISOString()) : '';
  });
  // Nova a partir de um dia: o fim já vem no mesmo dia (início + 1 h).
  const [fim, setFim] = useState(() => (base ? paraCampoDataHora(base.fim) : fimAoMudarInicio('', inicio, '')));
  const [cor, setCor] = useState(base?.cor ?? 'padrao');
  const [descricao, setDescricao] = useState(base?.descricao ?? '');
  const [erro, setErro] = useState('');

  function mudarInicio(novo) {
    setFim(fimAoMudarInicio(inicio, novo, fim));
    setInicio(novo);
  }
  const [enviando, setEnviando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  useEffect(() => {
    if (!confirmandoExclusao) return;
    const temporizador = setTimeout(() => setConfirmandoExclusao(false), TEMPO_CONFIRMACAO_MS);
    return () => clearTimeout(temporizador);
  }, [confirmandoExclusao]);

  async function executar(acao) {
    setErro('');
    setEnviando(true);
    try {
      await acao();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviando(false);
    }
  }

  function enviar(evento) {
    evento.preventDefault();
    const mensagem = validar({ titulo, inicio, fim });
    if (mensagem) return setErro(mensagem);
    executar(() => aoSalvar({
      ...base,
      id: atividade?.id ?? crypto.randomUUID(),
      titulo: titulo.trim(),
      descricao,
      inicio: deCampoDataHora(inicio),
      fim: deCampoDataHora(fim),
      cor,
    }));
  }

  function excluir() {
    if (!confirmandoExclusao) return setConfirmandoExclusao(true);
    executar(() => aoExcluir(atividade.id));
  }

  return (
    <form className="tela-formulario" onSubmit={enviar} noValidate>
      <header className="tela-formulario__barra">
        <button type="button" className="tela-formulario__cancelar" onClick={aoCancelar}>Cancelar</button>
        <h1 className="tela-formulario__titulo">{edicao ? 'Editar atividade' : 'Nova atividade'}</h1>
      </header>

      <div className="tela-formulario__campos">
        <div className="tela-formulario__campo">
          <label htmlFor="campo-titulo">Título</label>
          <input
            id="campo-titulo"
            name="titulo"
            autoComplete="off"
            type="text"
            value={titulo}
            maxLength={200}
            autoFocus={!edicao}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </div>
        <div className="tela-formulario__campo">
          <label htmlFor="campo-inicio">Início</label>
          <input id="campo-inicio"
            name="inicio"
            autoComplete="off" type="datetime-local" value={inicio} onChange={(e) => mudarInicio(e.target.value)} />
        </div>
        <div className="tela-formulario__campo">
          <label htmlFor="campo-fim">Fim</label>
          <input id="campo-fim"
            name="fim"
            autoComplete="off" type="datetime-local" value={fim} min={inicio || undefined} onChange={(e) => setFim(e.target.value)} />
        </div>
        <div className="tela-formulario__campo">
          <span className="tela-formulario__rotulo" aria-hidden="true">Cor</span>
          <div className="tela-formulario__cores" role="radiogroup" aria-label="Cor">
            {CORES.map(({ id, nome }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={cor === id}
                aria-label={nome}
                className="tela-formulario__cor"
                onClick={() => setCor(id)}
              >
                <span className="tela-formulario__cor-circulo" style={{ background: `var(--cor-atividade-${id})` }}>
                  {cor === id && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="tela-formulario__campo">
          <label htmlFor="campo-descricao">Descrição</label>
          <textarea
            id="campo-descricao"
            name="descricao"
            autoComplete="off"
            rows={4}
            value={descricao}
            maxLength={2000}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </div>

        {edicao && (
          <button type="button" className="tela-formulario__excluir" disabled={enviando} onClick={excluir}>
            {confirmandoExclusao ? 'Toque de novo para excluir' : 'Excluir atividade'}
          </button>
        )}
      </div>

      <footer className="tela-formulario__rodape">
        {erro && <p role="alert" className="tela-formulario__erro">{erro}</p>}
        <button type="submit" className="tela-formulario__salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </footer>
    </form>
  );
}
