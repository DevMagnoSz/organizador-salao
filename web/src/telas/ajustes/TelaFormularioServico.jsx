import { useEffect, useState } from 'react';
import { formatarDuracao } from '../../dominio/horarios.js';
import { paraCentavos, textoDeCentavos } from '../../dominio/financas.js';
import '../../estilos/formulario.css';

// De 15 a 240 min, de 5 em 5.
const DURACOES = Array.from({ length: 46 }, (_, i) => 15 + i * 5);

function Campo({ id, rotulo, children }) {
  return (
    <div className="formulario__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}

// servico = null cria um novo; senão edita. aoSalvar e aoExcluir podem lançar Error com .message.
export function TelaFormularioServico({ servico, aoSalvar, aoExcluir, aoCancelar }) {
  const edicao = servico !== null;
  const [nome, setNome] = useState(servico?.nome ?? '');
  const [duracao, setDuracao] = useState(servico?.duracao_min ?? 60);
  const [preco, setPreco] = useState(servico ? textoDeCentavos(servico.preco_centavos) : '');
  const [ativo, setAtivo] = useState(servico?.ativo ?? true);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Duração que não está na lista (dado antigo) entra mesmo assim, para não mudar sem aviso.
  const opcoesDuracao = DURACOES.includes(duracao) ? DURACOES : [...DURACOES, duracao].sort((a, b) => a - b);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function enviar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome do serviço.');
    const centavos = paraCentavos(preco);
    if (centavos === null) return setErro('Informe o preço (0 se não cobra).');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        id: servico?.id ?? crypto.randomUUID(),
        nome: nome.trim(),
        duracao_min: Number(duracao),
        preco_centavos: centavos,
        ativo,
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
      await aoExcluir(servico.id);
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
        <h1 className="formulario__titulo">{edicao ? 'Editar serviço' : 'Novo serviço'}</h1>
        <button type="submit" className="formulario__botao-barra formulario__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario__campos">
        {erro && <p role="alert" className="formulario__erro">{erro}</p>}

        <Campo id="campo-nome" rotulo="Nome">
          <input id="campo-nome" name="nome" type="text" autoComplete="off" maxLength={80}
            value={nome} onChange={(e) => setNome(e.target.value)} />
        </Campo>

        <Campo id="campo-duracao" rotulo="Duração">
          <select id="campo-duracao" name="duracao" value={duracao} onChange={(e) => setDuracao(Number(e.target.value))}>
            {opcoesDuracao.map((min) => <option key={min} value={min}>{formatarDuracao(min)}</option>)}
          </select>
        </Campo>

        <Campo id="campo-preco" rotulo="Preço (R$)">
          <input id="campo-preco" name="preco" type="text" inputMode="decimal" autoComplete="off" placeholder="0,00"
            value={preco} onChange={(e) => setPreco(e.target.value)} />
        </Campo>

        <div className="cartao-lista">
          <label className="linha">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
            <span className="linha__principal">
              Ativo
              <span className="linha__meta">Aparece ao agendar.</span>
            </span>
          </label>
        </div>

        {edicao && (
          <button type="button" className="botao-perigo" disabled={enviando} onClick={excluir}>
            {confirmando ? 'Toque de novo para excluir' : 'Excluir serviço'}
          </button>
        )}
      </div>
    </form>
  );
}
