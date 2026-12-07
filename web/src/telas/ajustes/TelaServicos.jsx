import { formatarDuracao } from '../../dominio/horarios.js';
import { formatarValor } from '../../dominio/financas.js';

// servicos: já sem os apagados e em ordem alfabética (hooks/useSalao.js).
export function TelaServicos({ servicos, aoNovo, aoEditar, aoVoltar }) {
  return (
    <main className="tela">
      <header className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Ajustes</button>
      </header>
      <h1 className="tela__titulo">Serviços</h1>

      {servicos.length === 0 ? (
        <p className="vazio">Cadastre os serviços que você faz, com o tempo de cada um. É com ele que a agenda calcula os horários.</p>
      ) : (
        <div className="cartao-lista">
          {servicos.map((servico) => (
            <button key={servico.id} type="button" className="linha" onClick={() => aoEditar(servico)}>
              <span className={`linha__principal${servico.ativo ? '' : ' ajustes-inativo'}`}>
                {servico.nome}
                <span className="linha__meta">
                  {formatarDuracao(servico.duracao_min)} · {formatarValor(servico.preco_centavos)}{servico.ativo ? '' : ' · inativo'}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      <button type="button" className="botao-primario ajustes-acao" onClick={aoNovo}>Novo serviço</button>
    </main>
  );
}
