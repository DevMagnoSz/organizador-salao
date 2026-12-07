import { useEffect, useState } from 'react';
import { economiaDoPacote } from '../../dominio/pacotes.js';
import { formatarValor, paraCentavos, textoDeCentavos } from '../../dominio/financas.js';
import '../../estilos/formulario.css';

const VALIDADES = [30, 60, 90, 120, 180, 365];
const MAX_QUANTIDADE = 50;

function Campo({ id, rotulo, children }) {
  return (
    <div className="formulario__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}

// pacote = null cria um novo; senão edita. servicos: todos (ativos e inativos).
// aoSalvar e aoExcluir podem lançar Error com .message.
export function TelaFormularioPacote({ pacote, servicos, aoSalvar, aoExcluir, aoCancelar }) {
  const edicao = pacote !== null;
  // Serviço inativo só aparece se já está no pacote.
  const visiveis = servicos.filter((s) => s.ativo || pacote?.itens.some((i) => i.servico_id === s.id));
  const [nome, setNome] = useState(pacote?.nome ?? '');
  const [quantidades, setQuantidades] = useState(() => Object.fromEntries(visiveis.map((s) => [
    s.id,
    String(pacote?.itens.find((i) => i.servico_id === s.id)?.quantidade ?? 0),
  ])));
  const [preco, setPreco] = useState(pacote ? textoDeCentavos(pacote.preco_centavos) : '');
  const [validade, setValidade] = useState(pacote?.validade_dias ?? 60);
  const [ativo, setAtivo] = useState(pacote?.ativo ?? true);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Validade que não está na lista (dado antigo) entra mesmo assim, para não mudar sem aviso.
  const opcoesValidade = VALIDADES.includes(validade) ? VALIDADES : [...VALIDADES, validade].sort((a, b) => a - b);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  const quantidadeDe = (id) => Number(quantidades[id] || 0);
  const quantidadesValidas = visiveis.every((s) => {
    const q = quantidadeDe(s.id);
    return Number.isInteger(q) && q >= 0 && q <= MAX_QUANTIDADE;
  });
  const itens = visiveis.filter((s) => quantidadeDe(s.id) >= 1).map((s) => ({ servico_id: s.id, quantidade: quantidadeDe(s.id) }));
  const centavosPreco = paraCentavos(preco);
  const economia = itens.length > 0
    ? economiaDoPacote({ itens, preco_centavos: centavosPreco ?? 0 }, servicos)
    : null;

  async function enviar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome do pacote.');
    if (!quantidadesValidas) return setErro(`A quantidade de cada serviço vai de 0 a ${MAX_QUANTIDADE}.`);
    if (centavosPreco === null) return setErro('Informe o preço do pacote (0 se não cobra).');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        id: pacote?.id ?? crypto.randomUUID(),
        nome: nome.trim(),
        itens,
        preco_centavos: centavosPreco,
        validade_dias: Number(validade),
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
      await aoExcluir(pacote.id);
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
        <h1 className="formulario__titulo">{edicao ? 'Editar pacote' : 'Novo pacote'}</h1>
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

        <div>
          <p className="rotulo-grupo">Serviços</p>
          <div className="cartao-lista">
            {visiveis.length === 0 && <p className="vazio">Cadastre os serviços antes.</p>}
            {visiveis.map((s) => (
              <div className="linha" key={s.id}>
                <span className={`linha__principal${s.ativo ? '' : ' ajustes-inativo'}`}>
                  {s.nome}
                  {!s.ativo && <span className="linha__meta">inativo</span>}
                </span>
                <input className="ajustes-quantidade" type="text" inputMode="numeric" aria-label={`Quantidade de ${s.nome}`}
                  value={quantidades[s.id]} onChange={(e) => setQuantidades((atuais) => ({ ...atuais, [s.id]: e.target.value }))} />
              </div>
            ))}
          </div>
          {economia && (
            <p className="ajuda">Avulso {formatarValor(economia.avulso)} · economia {formatarValor(economia.economia)}</p>
          )}
        </div>

        <Campo id="campo-preco" rotulo="Preço do pacote (R$)">
          <input id="campo-preco" name="preco" type="text" inputMode="decimal" autoComplete="off" placeholder="0,00"
            value={preco} onChange={(e) => setPreco(e.target.value)} />
        </Campo>

        <Campo id="campo-validade" rotulo="Validade">
          <select id="campo-validade" name="validade" value={validade} onChange={(e) => setValidade(Number(e.target.value))}>
            {opcoesValidade.map((dias) => <option key={dias} value={dias}>{dias} dias</option>)}
          </select>
        </Campo>

        <div className="cartao-lista">
          <label className="linha">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
            <span className="linha__principal">
              Ativo
              <span className="linha__meta">Aparece para vender.</span>
            </span>
          </label>
        </div>

        <p className="ajuda">Pacotes já vendidos não mudam ao editar.</p>

        {edicao && (
          <button type="button" className="botao-perigo" disabled={enviando} onClick={excluir}>
            {confirmando ? 'Toque de novo para excluir' : 'Excluir pacote'}
          </button>
        )}
      </div>
    </form>
  );
}
