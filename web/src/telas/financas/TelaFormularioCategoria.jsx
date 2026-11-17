import { useState } from 'react';
import { raizes, subcategoriasDe } from '../../dominio/financas.js';
import '../senhas/TelaFormularioSenha.css';

// categoria = null cria uma nova (subcategoria de `paiInicial`, se vier); senão edita.
// aoSalvar pode lançar Error com .message.
export function TelaFormularioCategoria({ categoria, paiInicial = null, categorias, aoSalvar, aoCancelar }) {
  const edicao = categoria !== null;
  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [paiId, setPaiId] = useState(categoria?.pai_id ?? paiInicial ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Categoria com subcategorias não vira subcategoria (só dois níveis).
  const podeMudarPai = !edicao || subcategoriasDe(categoria.id, categorias).length === 0;
  const titulo = edicao ? 'Editar categoria' : paiInicial ? 'Nova subcategoria' : 'Nova categoria';

  async function enviar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome da categoria.');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({ id: categoria?.id ?? crypto.randomUUID(), nome: nome.trim(), pai_id: paiId || null });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario-senha" onSubmit={enviar} noValidate>
      <header className="formulario-senha__barra">
        <button type="button" className="formulario-senha__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario-senha__titulo">{titulo}</h1>
        <button type="submit" className="formulario-senha__botao-barra formulario-senha__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario-senha__campos">
        {erro && <p role="alert" className="formulario-senha__erro">{erro}</p>}
        <div className="formulario-senha__campo">
          <label htmlFor="campo-nome-categoria">Nome</label>
          <input id="campo-nome-categoria" name="nome" type="text" autoComplete="off" maxLength={60}
            autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        {podeMudarPai && (
          <div className="formulario-senha__campo">
            <label htmlFor="campo-pai">Dentro de</label>
            <select id="campo-pai" name="pai_id" value={paiId} onChange={(e) => setPaiId(e.target.value)}>
              <option value="">Nenhuma (categoria principal)</option>
              {raizes(categorias).filter((r) => r.id !== categoria?.id).map((r) => (
                <option key={r.id} value={r.id}>{r.nome}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </form>
  );
}
