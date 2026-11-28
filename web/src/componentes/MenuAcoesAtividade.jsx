import { useEffect, useRef, useState } from 'react';
import { formatarDiaCurto, formatarHora } from '../dominio/datas.js';
import { chaveDia } from '../dominio/calendario.js';
import './MenuAcoesAtividade.css';

const Icone = ({ caminho }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {caminho.map((d) => <path key={d} d={d} />)}
  </svg>
);

const ICONES = {
  editar: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'],
  amanha: ['M5 12h14', 'm13 6 6 6-6 6'],
  mover: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'],
  pular: ['M5 4l10 8-10 8Z', 'M19 5v14'],
  calendarioMais: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'M12 13v5', 'M9.5 15.5h5'],
  duplicar: ['M9 9h11v11H9Z', 'M5 15V5h10'],
  excluir: ['M3 6h18', 'M8 6V4h8v2', 'M6 6l1 14h10l1-14', 'M10 11v5', 'M14 11v5'],
};

export function MenuAcoesAtividade({
  atividade, podeMoverParaAmanha,
  aoFechar, aoEditar, aoEditarEsteDia, aoMoverParaAmanha, aoMoverPara, aoPular, aoAdicionarAoCalendario, aoDuplicar, aoExcluir,
}) {
  const dialogo = useRef(null);
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');
  const [movendo, setMovendo] = useState(false);
  const [novaData, setNovaData] = useState(() => (atividade.inicio ? chaveDia(new Date(atividade.inicio)) : ''));

  useEffect(() => {
    dialogo.current.showModal();
  }, []);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  const excluir = async () => {
    if (!confirmando) {
      setConfirmando(true);
      return;
    }
    setExcluindo(true);
    setErro('');
    try {
      await aoExcluir();
    } catch (e) {
      setErro(e.message);
      setConfirmando(false);
      setExcluindo(false);
    }
  };

  const adicionarAoCalendario = async () => {
    setErro('');
    try {
      await aoAdicionarAoCalendario();
    } catch (e) {
      setErro(e.message);
    }
  };

  const { titulo, inicio, repeticao, ocorrencia } = atividade;
  const textoExcluir = excluindo ? 'Excluindo…' : confirmando ? 'Toque de novo para excluir' : 'Excluir';

  return (
    <dialog
      ref={dialogo}
      className="menu-acoes"
      aria-label={`Ações: ${titulo}`}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
    >
      {/* O conteúdo fica num bloco próprio: só o toque no fundo (fora dele) cai no <dialog> e fecha. */}
      <div className="menu-acoes__conteudo">
      <div className="menu-acoes__alca" aria-hidden="true" />
      <header className="menu-acoes__cabecalho">
        <h2 className="menu-acoes__titulo">{titulo}</h2>
        {inicio && (
          <p className="menu-acoes__meta">{formatarDiaCurto(inicio)} · {formatarHora(inicio)}</p>
        )}
      </header>

      <div className="menu-acoes__cartao">
        <button type="button" className="menu-acoes__acao" onClick={aoEditar}>
          <Icone caminho={ICONES.editar} />
          {ocorrencia ? 'Editar a série' : 'Editar'}
        </button>
        {ocorrencia && (
          <button type="button" className="menu-acoes__acao" onClick={aoEditarEsteDia}>
            <Icone caminho={ICONES.editar} />
            Editar só este dia
          </button>
        )}
        {podeMoverParaAmanha && !repeticao && (
          <button type="button" className="menu-acoes__acao" onClick={aoMoverParaAmanha}>
            <Icone caminho={ICONES.amanha} />
            Mover para amanhã
          </button>
        )}
        {inicio && !repeticao && (
          <button type="button" className="menu-acoes__acao" onClick={() => setMovendo((m) => !m)}>
            <Icone caminho={ICONES.mover} />
            Mover para…
          </button>
        )}
        {movendo && (
          <div className="menu-acoes__mover">
            <label htmlFor="menu-acoes-nova-data">Nova data</label>
            <input id="menu-acoes-nova-data" type="date" value={novaData} onChange={(e) => setNovaData(e.target.value)} />
            <button type="button" className="menu-acoes__mover-botao" disabled={!novaData} onClick={() => aoMoverPara(novaData)}>Mover</button>
          </div>
        )}
        {ocorrencia && (
          <button type="button" className="menu-acoes__acao" onClick={aoPular}>
            <Icone caminho={ICONES.pular} />
            Pular este dia
          </button>
        )}
        {inicio && (
          <button type="button" className="menu-acoes__acao" onClick={adicionarAoCalendario}>
            <Icone caminho={ICONES.calendarioMais} />
            Adicionar ao Calendário
          </button>
        )}
        <button type="button" className="menu-acoes__acao" onClick={aoDuplicar}>
          <Icone caminho={ICONES.duplicar} />
          Duplicar
        </button>
        <button type="button" className="menu-acoes__acao menu-acoes__acao--perigo" disabled={excluindo} onClick={excluir}>
          <Icone caminho={ICONES.excluir} />
          {textoExcluir}
        </button>
      </div>
      {erro && <p role="alert" className="menu-acoes__erro">{erro}</p>}

      <button type="button" className="menu-acoes__cancelar" onClick={aoFechar}>Cancelar</button>
      </div>
    </dialog>
  );
}
