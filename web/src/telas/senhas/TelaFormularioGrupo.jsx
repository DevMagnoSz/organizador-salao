import { useState } from 'react';
import './TelaFormularioSenha.css';

// grupo = null cria um novo; senão renomeia. aoSalvar pode lançar Error com .message.
export function TelaFormularioGrupo({ grupo, aoSalvar, aoCancelar }) {
  const edicao = grupo !== null;
  const [nome, setNome] = useState(grupo?.nome ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome do grupo.');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({ id: grupo?.id ?? crypto.randomUUID(), nome: nome.trim() });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario-senha" onSubmit={enviar} noValidate>
      <header className="formulario-senha__barra">
        <button type="button" className="formulario-senha__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario-senha__titulo">{edicao ? 'Renomear grupo' : 'Novo grupo'}</h1>
        <button type="submit" className="formulario-senha__botao-barra formulario-senha__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario-senha__campos">
        {erro && <p role="alert" className="formulario-senha__erro">{erro}</p>}
        <div className="formulario-senha__campo">
          <label htmlFor="campo-nome-grupo">Nome</label>
          <input id="campo-nome-grupo" name="nome" type="text" autoComplete="off" maxLength={60}
            autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
      </div>
    </form>
  );
}
