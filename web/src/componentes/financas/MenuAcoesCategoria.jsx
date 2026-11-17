import { useEffect, useRef, useState } from 'react';
import '../MenuAcoesAtividade.css';

// Folha de ações da categoria (reaproveita o visual do menu de atividades).
// aoApagar pode lançar Error com .message. Subcategoria não ganha subcategorias.
export function MenuAcoesCategoria({ categoria, aoFechar, aoRenomear, aoNovaSubcategoria, aoApagar }) {
  const dialogo = useRef(null);
  const [confirmando, setConfirmando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    dialogo.current.showModal();
  }, []);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function apagar() {
    if (!confirmando) return setConfirmando(true);
    setApagando(true);
    setErro('');
    try {
      await aoApagar();
    } catch (falha) {
      setErro(falha.message);
      setConfirmando(false);
      setApagando(false);
    }
  }

  const textoApagar = apagando ? 'Apagando…' : confirmando ? 'Toque de novo para apagar' : 'Apagar categoria';

  return (
    <dialog
      ref={dialogo}
      className="menu-acoes"
      aria-label={`Ações da categoria ${categoria.nome}`}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
    >
      <div className="menu-acoes__conteudo">
        <div className="menu-acoes__alca" aria-hidden="true" />
        <header className="menu-acoes__cabecalho">
          <h2 className="menu-acoes__titulo">{categoria.nome}</h2>
          <p className="menu-acoes__meta">Subcategorias também são apagadas; os gastos ficam em Sem categoria.</p>
        </header>

        <div className="menu-acoes__cartao">
          <button type="button" className="menu-acoes__acao" onClick={aoRenomear}>Renomear</button>
          {!categoria.pai_id && (
            <button type="button" className="menu-acoes__acao" onClick={aoNovaSubcategoria}>Nova subcategoria</button>
          )}
          <button type="button" className="menu-acoes__acao menu-acoes__acao--perigo" disabled={apagando} onClick={apagar}>
            {textoApagar}
          </button>
        </div>
        {erro && <p role="alert" className="menu-acoes__erro">{erro}</p>}

        <button type="button" className="menu-acoes__cancelar" onClick={aoFechar}>Cancelar</button>
      </div>
    </dialog>
  );
}
