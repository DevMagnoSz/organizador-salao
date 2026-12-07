import { formatarValor } from '../../dominio/financas.js';

// "4× Alongamento em gel + 1× Esmaltação"; serviço que não existe mais fica de fora.
const descreverItens = (pacote, servicos) => pacote.itens
  .map((item) => {
    const nome = servicos.find((s) => s.id === item.servico_id)?.nome;
    return nome ? `${item.quantidade}× ${nome}` : null;
  })
  .filter(Boolean)
  .join(' + ');

// pacotes e servicos: já sem os apagados e em ordem alfabética (hooks/useSalao.js).
export function TelaPacotes({ pacotes, servicos, aoNovo, aoEditar, aoVoltar }) {
  return (
    <main className="tela">
      <header className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Ajustes</button>
      </header>
      <h1 className="tela__titulo">Pacotes</h1>

      {servicos.length === 0 && <p className="vazio">Cadastre os serviços antes.</p>}

      {servicos.length > 0 && pacotes.length === 0 && (
        <p className="vazio">Pacote é um conjunto de sessões pagas antes, com validade (ex.: 4 alongamentos em 60 dias).</p>
      )}

      {pacotes.length > 0 && (
        <div className="cartao-lista">
          {pacotes.map((pacote) => (
            <button key={pacote.id} type="button" className="linha" onClick={() => aoEditar(pacote)}>
              <span className={`linha__principal${pacote.ativo ? '' : ' ajustes-inativo'}`}>
                {pacote.nome}
                <span className="linha__meta">
                  {descreverItens(pacote, servicos)} · {formatarValor(pacote.preco_centavos)} · {pacote.validade_dias} dias{pacote.ativo ? '' : ' · inativo'}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {servicos.length > 0 && (
        <button type="button" className="botao-primario ajustes-acao" onClick={aoNovo}>Novo pacote</button>
      )}
    </main>
  );
}
