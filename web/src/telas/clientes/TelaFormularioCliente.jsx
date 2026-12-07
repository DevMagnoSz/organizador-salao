import { useEffect, useState } from 'react';
import '../../estilos/formulario.css';

// cliente = null cria uma nova; senão edita. aoSalvar e aoExcluir podem lançar Error com .message.
export function TelaFormularioCliente({ cliente, aoSalvar, aoExcluir, aoCancelar }) {
  const edicao = cliente !== null;
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [telefone, setTelefone] = useState(cliente?.telefone ?? '');
  const [observacoes, setObservacoes] = useState(cliente?.observacoes ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function enviar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome.');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        id: cliente?.id ?? crypto.randomUUID(),
        nome: nome.trim(),
        telefone: telefone.trim(),
        observacoes: observacoes.trim(),
      });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  async function excluir() {
    if (!confirmando) return setConfirmando(true);
    setEnviando(true);
    setErro('');
    try {
      await aoExcluir(cliente.id);
    } catch (falha) {
      setErro(falha.message);
      setConfirmando(false);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <header className="formulario__barra">
        <button type="button" className="formulario__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario__titulo">{edicao ? 'Editar cliente' : 'Nova cliente'}</h1>
        <button type="submit" className="formulario__botao-barra formulario__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario__campos">
        {erro && <p role="alert" className="formulario__erro">{erro}</p>}

        <div className="formulario__campo">
          <label htmlFor="campo-nome">Nome</label>
          <input id="campo-nome" name="nome" type="text" autoComplete="off" maxLength={120}
            autoFocus={!edicao} value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>

        <div className="formulario__campo">
          <label htmlFor="campo-telefone">Telefone</label>
          <input id="campo-telefone" name="telefone" type="text" inputMode="tel" autoComplete="off" placeholder="(11) 98765-4321"
            value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </div>

        <div className="formulario__campo">
          <label htmlFor="campo-observacoes">Observações</label>
          <textarea id="campo-observacoes" name="observacoes" autoComplete="off" rows={5} maxLength={2000}
            placeholder="Alergias, preferências, formato da unha…" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </div>

        {edicao && (
          <button type="button" className="botao-perigo" disabled={enviando} onClick={excluir}>
            {confirmando ? 'Toque de novo para excluir' : 'Excluir cliente'}
          </button>
        )}
      </div>
    </form>
  );
}
