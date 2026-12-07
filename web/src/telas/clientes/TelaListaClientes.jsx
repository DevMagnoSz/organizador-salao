import { useState } from 'react';
import { buscarClientes, formatarTelefone } from '../../dominio/clientes.js';
import './TelaListaClientes.css';

export function TelaListaClientes({ clientes, aoAbrirCliente, aoNovaCliente }) {
  const [termo, setTermo] = useState('');
  const encontradas = buscarClientes(clientes, termo);

  let conteudo;
  if (clientes.length === 0) {
    conteudo = <p className="vazio">Nenhuma cliente ainda — toque em Nova cliente.</p>;
  } else if (encontradas.length === 0) {
    conteudo = <p className="vazio">Nenhuma cliente encontrada.</p>;
  } else {
    conteudo = (
      <div className="cartao-lista">
        {encontradas.map((cliente) => (
          <button key={cliente.id} type="button" className="linha" onClick={() => aoAbrirCliente(cliente.id)}>
            <span className="linha__principal">
              {cliente.nome}
              {cliente.telefone && <span className="linha__meta">{formatarTelefone(cliente.telefone)}</span>}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <main className="tela">
      <h1 className="tela__titulo">Clientes</h1>
      <input className="clientes-busca" type="search" aria-label="Buscar cliente" placeholder="Nome ou telefone…" autoComplete="off"
        value={termo} onChange={(e) => setTermo(e.target.value)} />
      <div className="clientes-corpo">{conteudo}</div>
      <button type="button" className="botao-primario clientes-nova" onClick={aoNovaCliente}>Nova cliente</button>
    </main>
  );
}
