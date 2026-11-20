import { useState } from 'react';
import { buscar } from '../dominio/busca.js';
import { formatarDiaCurto, formatarHora } from '../dominio/datas.js';
import { LinhaGasto } from '../componentes/financas/LinhaGasto.jsx';
import './TelaBusca.css';

const metaAtividade = (a) => {
  if (!a.inicio) return 'Sem data';
  const dia = formatarDiaCurto(a.inicio);
  return a.dia_inteiro ? `${dia} · Dia inteiro` : `${dia} · ${formatarHora(a.inicio)}`;
};

// atividades e gastos: listas completas (a busca filtra); categorias: para o nome e a busca em gastos.
export function TelaBusca({ atividades, gastos, categorias, aoAbrirAtividade, aoAbrirGasto, aoVoltar }) {
  const [termo, setTermo] = useState('');
  const vazio = termo.trim() === '';
  const resultado = buscar(termo, { atividades, gastos, categorias });
  const semResultado = !vazio && resultado.atividades.length === 0 && resultado.gastos.length === 0;

  return (
    <main className="tela-busca">
      <div className="tela-busca__barra">
        <input
          type="search"
          autoFocus
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-label="Buscar"
          placeholder="Atividades e gastos"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
        />
        <button type="button" className="tela-busca__cancelar" onClick={aoVoltar}>Cancelar</button>
      </div>

      <div className="tela-busca__corpo">
        {vazio && <p className="tela-busca__aviso">Busque por título, descrição ou categoria.</p>}
        {semResultado && <p className="tela-busca__aviso">Nada encontrado para “{termo.trim()}”.</p>}

        {resultado.atividades.length > 0 && (
          <section>
            <h2 className="tela-busca__rotulo">Atividades</h2>
            <div className="tela-busca__cartao">
              {resultado.atividades.map((a) => (
                <button key={a.id} type="button" className="tela-busca__atividade" onClick={() => aoAbrirAtividade(a)}>
                  <span className="tela-busca__titulo">{a.titulo}</span>
                  <span className="tela-busca__meta">{metaAtividade(a)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {resultado.gastos.length > 0 && (
          <section>
            <h2 className="tela-busca__rotulo">Gastos</h2>
            <ul className="tela-busca__cartao tela-busca__gastos">
              {resultado.gastos.map((g) => (
                <LinhaGasto key={g.id} gasto={g} categorias={categorias} aoAbrir={aoAbrirGasto} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
