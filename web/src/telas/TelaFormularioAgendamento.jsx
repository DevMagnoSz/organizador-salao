import { Fragment, useEffect, useRef, useState } from 'react';
import { TEXTO_MOTIVO, eFolga, formatarDuracao, formatarMinutos, motivoOcupado, paraMinutos, sugerirHorarios } from '../dominio/horarios.js';
import { montarItens, somarDuracao, somarPreco } from '../dominio/pacotes.js';
import { formatarValor, hojeLocal, rotuloDia } from '../dominio/financas.js';
import '../estilos/formulario.css';
import './TelaFormularioAgendamento.css';

const NOVA = '__nova';
const ESPERA_CADASTRO_MS = 5000;

// Mesma regra de servicos/api.js: com DDD, 10 ou 11 números (aceita +55, espaços e traços).
const telefoneCompleto = (texto) => /^\d{10,11}$/.test(texto.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''));

function Campo({ id, rotulo, children }) {
  return (
    <div className="formulario__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}

// agendamento = null cria um novo (preenchido por `inicial`); senão remarca/edita.
// aoSalvar e aoCriarCliente podem lançar Error com .message.
export function TelaFormularioAgendamento({ agendamento, inicial = {}, clientes, servicos, vendas, dados, agora, aoSalvar, aoCriarCliente, aoCancelar }) {
  const edicao = agendamento !== null;
  const hoje = hojeLocal(agora);
  const minutoAtual = agora.getHours() * 60 + agora.getMinutes();

  const [clienteId, setClienteId] = useState(agendamento?.cliente_id ?? inicial.cliente_id ?? '');
  const [nomeNova, setNomeNova] = useState('');
  const [telefoneNova, setTelefoneNova] = useState('');
  const [escolhidos, setEscolhidos] = useState(
    () => (edicao ? agendamento.itens.map((i) => i.servico_id) : servicos.some((s) => s.id === inicial.servico_id) ? [inicial.servico_id] : []),
  );
  const [data, setData] = useState(agendamento?.data ?? inicial.data ?? hoje);
  // Em edição, os itens originais valem até a usuária mexer em cliente, serviços ou dia.
  const [mexeu, setMexeu] = useState(false);
  const [avulsos, setAvulsos] = useState(() => new Set()); // serviços pagos à parte, sem gastar sessão do pacote
  const [inicio, setInicio] = useState(agendamento?.inicio_min ?? inicial.inicio_min ?? null);
  const [encaixe, setEncaixe] = useState(agendamento?.encaixe === true);
  const [observacoes, setObservacoes] = useState(agendamento?.observacoes ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cadastrada, setCadastrada] = useState(false);
  const cadastrando = useRef(false);
  const refErro = useRef(null);
  // O formulário é comprido: o erro aparece no topo, então leva a tela até ele.
  useEffect(() => { if (erro) refErro.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [erro]);

  const mostrarNova = clientes.length === 0 || clienteId === NOVA;
  const escolhidosCompletos = escolhidos.map((id) => servicos.find((s) => s.id === id)).filter(Boolean);
  const vendasDaCliente = vendas.filter((v) => v.cliente_id === clienteId);
  const itens = edicao && !mexeu
    ? agendamento.itens
    : montarItens(escolhidosCompletos, vendasDaCliente, dados.agendamentos, data, agendamento?.id, avulsos);
  // Serviços que teriam sessão de pacote disponível (para oferecer "Cobrar avulso" / "Usar o pacote").
  const comPacote = new Set(montarItens(escolhidosCompletos, vendasDaCliente, dados.agendamentos, data, agendamento?.id)
    .filter((i) => i.pacote_cliente_id).map((i) => i.servico_id));
  const soma = somarDuracao(itens);
  // O tempo vem do cadastro de cada serviço; remarcar sem mexer nos serviços mantém o tempo gravado.
  const duracao = edicao && !mexeu ? agendamento.duracao_min : soma;
  const duracaoValida = duracao >= 5 && duracao <= 720;

  const listaServicos = servicos.filter((s) => s.ativo !== false || escolhidos.includes(s.id));
  const ignorarId = agendamento?.id ?? null;
  const sugestoes = data && duracaoValida
    ? sugerirHorarios(data, duracao, dados, { naoAntesDe: data === hoje ? minutoAtual : 0, ignorarId })
    : [];
  const ocupado = inicio !== null && data && duracaoValida ? motivoOcupado(data, inicio, duracao, dados, ignorarId) : null;
  const clienteConflito = ocupado?.agendamento && clientes.find((c) => c.id === ocupado.agendamento.cliente_id);
  const passaDaMeiaNoite = inicio !== null && duracaoValida && inicio + duracao > 24 * 60;

  // Mudou dia, duração ou serviços: o horário escolhido só continua se ainda estiver livre.
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    if (inicio !== null && data && duracaoValida && motivoOcupado(data, inicio, duracao, dados, ignorarId)) {
      setInicio(null);
      setEncaixe(false);
    }
  }, [data, duracao, duracaoValida, escolhidos.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  function alternarAvulso(id) {
    setMexeu(true);
    setAvulsos((atual) => { const novo = new Set(atual); if (novo.has(id)) novo.delete(id); else novo.add(id); return novo; });
  }

  function alternarServico(id) {
    setMexeu(true);
    setEscolhidos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  function escolherHorario(minutos) {
    setInicio(minutos);
    setEncaixe(false);
  }

  // Devolve o id da cliente criada, ou null se falhou (o erro aparece no topo).
  async function cadastrarCliente() {
    if (cadastrando.current) return null;
    cadastrando.current = true;
    setErro('');
    setEnviando(true);
    let id = crypto.randomUUID();
    try {
      await aoCriarCliente({ id, nome: nomeNova.trim(), telefone: telefoneNova.trim() });
      setMexeu(true);
      setClienteId(id);
      setNomeNova('');
      setTelefoneNova('');
      setCadastrada(true);
    } catch (falha) {
      setErro(falha.message);
      id = null;
    }
    setEnviando(false);
    cadastrando.current = false;
    return id;
  }

  // Nome e telefone completos: 5 s depois da última tecla a cliente é cadastrada e já fica escolhida.
  useEffect(() => {
    if (!mostrarNova || !nomeNova.trim() || !telefoneCompleto(telefoneNova)) return undefined;
    const espera = setTimeout(cadastrarCliente, ESPERA_CADASTRO_MS);
    return () => clearTimeout(espera);
  }, [mostrarNova, nomeNova, telefoneNova]); // eslint-disable-line react-hooks/exhaustive-deps

  async function enviar(evento) {
    evento.preventDefault();
    let cliente = clienteId;
    // Nova cliente digitada mas ainda não cadastrada: Salvar cadastra junto.
    if (mostrarNova && nomeNova.trim()) {
      cliente = await cadastrarCliente();
      if (!cliente) return undefined;
    }
    if (!cliente || cliente === NOVA) return setErro('Escolha a cliente.');
    if (itens.length === 0) return setErro('Escolha ao menos um serviço.');
    if (!data) return setErro('Informe o dia.');
    if (!duracaoValida) return setErro('O atendimento precisa ter até 12 h.');
    if (inicio === null) return setErro('Escolha o horário.');
    if (passaDaMeiaNoite) return setErro('O atendimento precisa terminar até 24:00.');
    if (ocupado && !encaixe) return setErro('Marque "Encaixar mesmo assim" para usar esse horário.');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        ...agendamento,
        id: agendamento?.id ?? crypto.randomUUID(),
        cliente_id: cliente,
        data,
        inicio_min: inicio,
        duracao_min: duracao,
        itens,
        status: agendamento?.status ?? 'agendado',
        encaixe: Boolean(ocupado),
        observacoes: observacoes.trim(),
      });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  const recomendadas = sugestoes.filter((s) => s.recomendado);
  const outras = sugestoes.filter((s) => !s.recomendado);
  const chip = (s, grande) => (
    <button key={s.inicio} type="button" className={`chip${grande ? ' chip--grande' : ''}`} aria-pressed={inicio === s.inicio}
      onClick={() => escolherHorario(s.inicio)}>
      {formatarMinutos(s.inicio)}
    </button>
  );

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <header className="formulario__barra">
        <button type="button" className="formulario__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario__titulo">{edicao ? 'Remarcar' : 'Novo horário'}</h1>
        <button type="submit" className="formulario__botao-barra formulario__botao-barra--salvar" disabled={enviando || Boolean(ocupado && !encaixe)}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario__campos">
        {erro && <p role="alert" ref={refErro} className="formulario__erro">{erro}</p>}

        {clientes.length > 0 && (
          <Campo id="campo-cliente" rotulo="Cliente">
            <select id="campo-cliente" name="cliente_id" value={clienteId}
              onChange={(e) => { setMexeu(true); setCadastrada(false); setClienteId(e.target.value); }}>
              <option value="">Escolha a cliente</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              <option value={NOVA}>＋ Nova cliente</option>
            </select>
            {cadastrada && <p className="ajuda" role="status">Cliente cadastrada e escolhida.</p>}
          </Campo>
        )}
        {mostrarNova && (
          <div className="agendamento__nova">
            <Campo id="campo-nome-nova" rotulo="Nome da cliente">
              <input id="campo-nome-nova" type="text" autoComplete="off" maxLength={80} value={nomeNova} onChange={(e) => setNomeNova(e.target.value)} />
            </Campo>
            <Campo id="campo-telefone-nova" rotulo="Telefone com DDD (opcional)">
              <input id="campo-telefone-nova" type="tel" inputMode="tel" autoComplete="off" value={telefoneNova} onChange={(e) => setTelefoneNova(e.target.value)} />
            </Campo>
            <p className="ajuda">Com nome e telefone preenchidos, ela é cadastrada sozinha em 5 segundos.</p>
            <button type="button" className="botao-secundario" disabled={enviando || !nomeNova.trim()} onClick={cadastrarCliente}>Cadastrar agora</button>
          </div>
        )}

        <fieldset className="agendamento__servicos">
          <legend>Serviços</legend>
          {listaServicos.length === 0 && <p className="ajuda">Nenhum serviço cadastrado. Cadastre em Ajustes.</p>}
          {listaServicos.map((s) => {
            const item = itens.find((i) => i.servico_id === s.id);
            const venda = item?.pacote_cliente_id && vendas.find((v) => v.id === item.pacote_cliente_id);
            return (
              <Fragment key={s.id}>
              <label className="agendamento__servico">
                <input type="checkbox" checked={escolhidos.includes(s.id)} onChange={() => alternarServico(s.id)} />
                <span className="agendamento__servico-nome">
                  {s.nome}
                  <small>{formatarDuracao(s.duracao_min)}</small>
                </span>
                <span className="numero agendamento__servico-preco">
                  {venda ? `pacote “${venda.nome}”` : formatarValor(s.preco_centavos)}
                </span>
              </label>
              {escolhidos.includes(s.id) && comPacote.has(s.id) && (
                <div className="agendamento__pacote">
                  <span>{venda ? 'Usando 1 sessão do pacote.' : 'Avulso: não usa o pacote.'}</span>
                  <button type="button" className="botao-texto" onClick={() => alternarAvulso(s.id)}>
                    {venda ? 'Cobrar avulso' : 'Usar o pacote'}
                  </button>
                </div>
              )}
              </Fragment>
            );
          })}
          {itens.length > 0 && (
            <p className="agendamento__total numero">Total: {formatarDuracao(soma)} · {formatarValor(somarPreco(itens))}</p>
          )}
        </fieldset>

        <Campo id="campo-dia" rotulo="Dia">
          <div className="agendamento__dia">
            <input id="campo-dia" name="data" type="date" value={data} onChange={(e) => { setMexeu(true); setData(e.target.value); }} />
            {data && (
              <span className="agendamento__dia-rotulo">
                {rotuloDia(data, hoje)}
                {eFolga(data, dados) && ' · Folga'}
              </span>
            )}
          </div>
        </Campo>

        <section className="agendamento__horarios" aria-labelledby="titulo-horario">
          <h2 id="titulo-horario" className="rotulo-grupo">Horário</h2>
          {!duracaoValida && <p className="ajuda">{itens.length ? 'O atendimento passa de 12 h.' : 'Escolha o serviço para ver os horários livres.'}</p>}
          {duracaoValida && sugestoes.length === 0 && (
            <p className="ajuda">Nenhum horário livre para {formatarDuracao(duracao)} neste dia.</p>
          )}
          {recomendadas.length > 0 && <div className="agendamento__chips" role="group" aria-label="Horários recomendados">{recomendadas.map((s) => chip(s, true))}</div>}
          {outras.length > 0 && (
            <>
              <h3 className="rotulo-grupo">Outros horários</h3>
              <div className="agendamento__chips agendamento__chips--pequenos" role="group" aria-label="Outros horários">{outras.map((s) => chip(s, false))}</div>
            </>
          )}
          {inicio !== null && duracaoValida && (
            <p className="agendamento__fim numero">{formatarMinutos(inicio)} – {formatarMinutos(inicio + duracao)}</p>
          )}
        </section>

        <Campo id="campo-outro-horario" rotulo="Outro horário">
          <input id="campo-outro-horario" name="inicio" type="time" step="300" value={inicio === null ? '' : formatarMinutos(inicio)}
            onChange={(e) => escolherHorario(paraMinutos(e.target.value))} />
        </Campo>
        {passaDaMeiaNoite && <p className="formulario__erro">O atendimento precisa terminar até 24:00.</p>}
        {ocupado && !passaDaMeiaNoite && (
          <div className="agendamento__encaixe">
            <p className="formulario__erro">
              {TEXTO_MOTIVO[ocupado.motivo]}
              {clienteConflito && ` (${clienteConflito.nome})`}
            </p>
            <label className="agendamento__servico">
              <input type="checkbox" checked={encaixe} onChange={(e) => setEncaixe(e.target.checked)} />
              <span className="agendamento__servico-nome">Encaixar mesmo assim</span>
            </label>
          </div>
        )}

        <Campo id="campo-observacoes" rotulo="Observações (opcional)">
          <textarea id="campo-observacoes" name="observacoes" rows={3} maxLength={1000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </Campo>

        <button type="submit" className="botao-primario" disabled={enviando || Boolean(ocupado && !encaixe)}>
          {enviando ? 'Salvando…' : edicao ? 'Salvar alterações' : 'Agendar horário'}
        </button>
      </div>
    </form>
  );
}
