// Receita dos atendimentos (aba Finanças). Funções puras.
// Só conta atendimento `concluido`, no dia do atendimento. Item avulso vale o preço gravado nele;
// sessão de pacote vale o preço da venda dividido pelo número de sessões (venda cancelada = 0).
import { deslocarMes, nomeMes, nomeMesCurto } from './financas.js';
import { diaDaSemana, somarDias } from './horarios.js';

export const PERIODOS = [
  { id: 'semana', nome: 'Semana' },
  { id: 'mes', nome: 'Mês' },
  { id: 'trimestre', nome: 'Trimestre' },
  { id: 'semestre', nome: 'Semestre' },
  { id: 'ano', nome: 'Ano' },
];
const MESES_DO_PERIODO = { mes: 1, trimestre: 3, semestre: 6, ano: 12 };
const NOMES_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const paraData = (dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d); };

// Período que contém `dia`: { tipo, inicio, fim (exclusivo), nome }. Semana de domingo a sábado, como na Agenda.
export function periodoDe(tipo, dia) {
  if (tipo === 'semana') {
    const inicio = somarDias(dia, -diaDaSemana(dia));
    const fim = somarDias(inicio, 7);
    return { tipo, inicio, fim, nome: formatoDiaMes.formatRange(paraData(inicio), paraData(somarDias(fim, -1))) };
  }
  const meses = MESES_DO_PERIODO[tipo];
  const ano = dia.slice(0, 4);
  const mesInicial = Math.floor((Number(dia.slice(5, 7)) - 1) / meses) * meses + 1;
  const inicio = `${ano}-${String(mesInicial).padStart(2, '0')}-01`;
  const fim = `${deslocarMes(inicio.slice(0, 7), meses)}-01`;
  const ordem = (mesInicial - 1) / meses + 1;
  const nome = { mes: nomeMes(inicio.slice(0, 7)), trimestre: `${ordem}º trimestre de ${ano}`, semestre: `${ordem}º semestre de ${ano}`, ano }[tipo];
  return { tipo, inicio, fim, nome };
}

export function deslocarPeriodo(periodo, delta) {
  if (periodo.tipo === 'semana') return periodoDe('semana', somarDias(periodo.inicio, 7 * delta));
  return periodoDe(periodo.tipo, `${deslocarMes(periodo.inicio.slice(0, 7), MESES_DO_PERIODO[periodo.tipo] * delta)}-01`);
}

// Período anterior para comparar. Se `periodo` ainda está em curso, corta o anterior no mesmo
// número de dias já passados (1 a 7 de dezembro × 1 a 7 de novembro). { periodo, parcial }
export function periodoDeComparacao(periodo, hoje) {
  const anterior = deslocarPeriodo(periodo, -1);
  if (!(periodo.inicio <= hoje && hoje < periodo.fim)) return { periodo: anterior, parcial: false };
  let dias = 0;
  for (let d = periodo.inicio; d <= hoje; d = somarDias(d, 1)) dias += 1;
  const fim = somarDias(anterior.inicio, dias);
  return { periodo: { ...anterior, fim: fim < anterior.fim ? fim : anterior.fim }, parcial: true };
}

// ponytail: arredonda por sessão; a soma das sessões pode diferir do preço do pacote em alguns centavos.
function valorDoItem(item, vendasPorId) {
  if (!item.pacote_cliente_id) return item.preco_centavos;
  const venda = vendasPorId.get(item.pacote_cliente_id);
  if (!venda || venda.cancelado) return 0;
  const sessoes = venda.itens.reduce((soma, i) => soma + i.quantidade, 0);
  return sessoes ? Math.round(venda.preco_centavos / sessoes) : 0;
}

// Um lançamento por item de atendimento concluído no período.
export function lancamentos(agendamentos, vendas, periodo) {
  const vendasPorId = new Map(vendas.map((v) => [v.id, v]));
  return agendamentos
    .filter((a) => a.status === 'concluido' && a.data >= periodo.inicio && a.data < periodo.fim)
    .flatMap((a) => a.itens.map((item) => ({
      agendamento_id: a.id, data: a.data, cliente_id: a.cliente_id, servico_id: item.servico_id,
      nome: item.nome, valor: valorDoItem(item, vendasPorId), pacote: Boolean(item.pacote_cliente_id),
    })));
}

const somar = (lista) => lista.reduce((s, l) => s + l.valor, 0);

function agruparPor(lista, chave, nome) {
  const grupos = new Map();
  for (const l of lista) {
    const k = chave(l);
    const g = grupos.get(k) ?? { chave: k, nome: nome(l), total: 0, atendimentos: new Set() };
    g.total += l.valor;
    g.atendimentos.add(l.agendamento_id);
    grupos.set(k, g);
  }
  return [...grupos.values()].map((g) => ({ ...g, atendimentos: g.atendimentos.size }));
}

// Colunas do tempo: dias (semana, mês), semanas (trimestre) ou meses (semestre, ano), todas presentes, mesmo zeradas.
function baldes(periodo) {
  const lista = [];
  if (periodo.tipo === 'semana' || periodo.tipo === 'mes') {
    for (let d = periodo.inicio; d < periodo.fim; d = somarDias(d, 1)) {
      lista.push({ chave: d, nome: periodo.tipo === 'semana' ? NOMES_SEMANA[diaDaSemana(d)] : String(Number(d.slice(8))) });
    }
  } else if (periodo.tipo === 'trimestre') {
    for (let d = periodo.inicio; d < periodo.fim; d = somarDias(d, 7 - diaDaSemana(d))) {
      lista.push({ chave: d, nome: `${Number(d.slice(8))}/${Number(d.slice(5, 7))}` });
    }
  } else {
    for (let m = periodo.inicio.slice(0, 7); `${m}-01` < periodo.fim; m = deslocarMes(m, 1)) {
      lista.push({ chave: m, nome: nomeMesCurto(m) });
    }
  }
  return lista;
}

function baldeDe(dia, periodo) {
  if (periodo.tipo === 'semana' || periodo.tipo === 'mes') return dia;
  if (periodo.tipo === 'trimestre') {
    const domingo = somarDias(dia, -diaDaSemana(dia));
    return domingo < periodo.inicio ? periodo.inicio : domingo;
  }
  return dia.slice(0, 7);
}

const decrescente = (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR');

// Tudo o que o painel de receita mostra para um período.
export function resumoReceita(agendamentos, vendas, periodo) {
  const lista = lancamentos(agendamentos, vendas, periodo);
  const doPeriodo = agendamentos.filter((a) => a.data >= periodo.inicio && a.data < periodo.fim);
  const atendimentos = doPeriodo.filter((a) => a.status === 'concluido').length;
  const faltas = doPeriodo.filter((a) => a.status === 'faltou').length;
  const total = somar(lista);
  const porTempo = new Map(baldes(periodo).map((b) => [b.chave, { ...b, total: 0 }]));
  for (const l of lista) porTempo.get(baldeDe(l.data, periodo)).total += l.valor;
  const porDiaSemana = NOMES_SEMANA.map((nome, i) => ({ chave: String(i), nome, total: 0, atendimentos: 0 }));
  for (const g of agruparPor(lista, (l) => l.agendamento_id, (l) => l.data)) {
    const dia = porDiaSemana[diaDaSemana(g.nome)];
    dia.total += g.total;
    dia.atendimentos += 1;
  }
  return {
    total,
    atendimentos,
    ticketMedio: atendimentos ? Math.round(total / atendimentos) : 0,
    faltas,
    cancelados: doPeriodo.filter((a) => a.status === 'cancelado').length,
    taxaFaltas: atendimentos + faltas ? Math.round((faltas / (atendimentos + faltas)) * 100) : 0,
    dePacote: somar(lista.filter((l) => l.pacote)),
    avulso: somar(lista.filter((l) => !l.pacote)),
    porTempo: [...porTempo.values()],
    porServico: agruparPor(lista, (l) => l.servico_id, (l) => l.nome).sort(decrescente),
    porCliente: agruparPor(lista, (l) => l.cliente_id, (l) => l.cliente_id).sort(decrescente),
    porDiaSemana,
  };
}

// Fatias da pizza: as `maximo` maiores e o resto somado em "Outros".
export function fatias(itens, maximo = 5) {
  if (itens.length <= maximo) return itens;
  const resto = itens.slice(maximo);
  return [...itens.slice(0, maximo), { chave: 'outros', nome: 'Outros', total: resto.reduce((s, i) => s + i.total, 0) }];
}

// Variação percentual inteira; null quando não há base de comparação.
export function variacao(atual, anterior) {
  if (anterior === 0) return null;
  return Math.round((atual - anterior) / anterior * 100);
}
