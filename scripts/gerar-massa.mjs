// Massa de dados para testar o app: gera um backup criptografado para restaurar em Ajustes → Restaurar.
// Datas relativas a hoje, então a massa fica sempre "atual": um ano de atendimentos até 7 dias à frente.
// Uso: node scripts/gerar-massa.mjs [arquivo de saída] [frase-senha]
//      (padrão: massa-de-dados.json e a frase "massa-de-testes")
import { writeFile } from 'node:fs/promises';
import { criptografarBackup } from '../web/src/dominio/backup.js';
import { parcelar, somarMeses } from '../web/src/dominio/parcelas.js';
import {
  validarAgendamento, validarBloqueio, validarCategoriaGasto, validarCliente, validarExpediente, validarFolga, validarGasto,
  validarPacote, validarServico, validarVendaPacote,
} from '../web/src/dominio/validacao.js';
import { EXPEDIENTE_PADRAO, sugerirHorarios } from '../web/src/dominio/horarios.js';
import { montarItens, somarDuracao, venderPacote } from '../web/src/dominio/pacotes.js';

const [saida = 'massa-de-dados.json', frase = 'massa-de-testes'] = process.argv.slice(2);
const id = () => crypto.randomUUID();
const dois = (n) => String(n).padStart(2, '0');
const agora = new Date();
const hoje = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
const diaMais = (n) => { const d = new Date(agora); d.setDate(d.getDate() + n); return d; };
const diaTexto = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
// Dia `dia` do mês deslocado em `meses` a partir deste (limitado ao fim do mês).
const noMes = (meses, dia) => somarMeses(`${hoje.slice(0, 8)}${dois(dia)}`, meses);

// Sorteio com semente: a mesma massa a cada execução (menos os ids).
let semente = 42;
const sortear = () => ((semente = (semente * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const escolher = (lista) => lista[Math.floor(sortear() * lista.length)];

// ---------- Salão ----------
// Horários montados com as sugestões da própria agenda: nada se sobrepõe nem fica fora do expediente.
const expediente = validarExpediente({ ...EXPEDIENTE_PADRAO, intervalo_min: 10 });
const servicos = [];
const servico = (nome, duracao_min, reais) => {
  const s = validarServico({ id: id(), nome, duracao_min, preco_centavos: reais * 100 }, servicos);
  servicos.push(s);
  return s;
};
const mao = servico('Mão', 45, 35);
const pe = servico('Pé', 45, 40);
const maoPe = servico('Mão + pé', 80, 70);
const esmaltacao = servico('Esmaltação em gel', 60, 70);
const alongamento = servico('Alongamento em gel', 120, 150);
const manutencao = servico('Manutenção do alongamento', 90, 100);
servicos.push(validarServico({ id: id(), nome: 'Spa dos pés', duracao_min: 60, preco_centavos: 6000, ativo: false }, servicos));

const pacotes = [
  validarPacote({ id: id(), nome: '4 manutenções', itens: [{ servico_id: manutencao.id, quantidade: 4 }], preco_centavos: 36000, validade_dias: 60 }, [], servicos),
];
pacotes.push(validarPacote({ id: id(), nome: 'Mão e pé do mês', itens: [{ servico_id: mao.id, quantidade: 4 }, { servico_id: pe.id, quantidade: 2 }],
  preco_centavos: 18000, validade_dias: 30 }, pacotes, servicos));

const clientes = ['Ana Paula Souza', 'Carla Mendes', 'Juliana Prado', 'Renata Lima', 'Fernanda Rocha', 'Bianca Torres',
  'Patrícia Gomes', 'Luciana Alves', 'Camila Duarte', 'Mariana Freitas', 'Tatiane Ribeiro', 'Débora Nunes']
  .map((nome, i) => validarCliente({ id: id(), nome, telefone: `119${dois(80 + i)}${String(1000 + i * 37).padStart(4, '0')}${dois(i)}`,
    observacoes: i === 1 ? 'Alergia a acetona comum — usar removedor sem acetona.' : i === 3 ? 'Prefere formato amendoado.' : '' }));
const cliente = (primeiroNome) => clientes.find((c) => c.nome.startsWith(primeiroNome));

const vendas = [
  validarVendaPacote(venderPacote(pacotes[0], cliente('Carla').id, diaTexto(diaMais(-25))), clientes),
  validarVendaPacote(venderPacote(pacotes[1], cliente('Juliana').id, diaTexto(diaMais(-10))), clientes),
  validarVendaPacote({ ...venderPacote(pacotes[1], cliente('Renata').id, diaTexto(diaMais(-50))) }, clientes), // vencido
];
// Vendas antigas, para a receita de pacote aparecer ao longo do ano.
for (const dias of [-330, -260, -190, -120, -85]) vendas.push(validarVendaPacote(venderPacote(pacotes[0], cliente('Carla').id, diaTexto(diaMais(dias))), clientes));
for (const dias of [-300, -240, -160, -100]) vendas.push(validarVendaPacote(venderPacote(pacotes[1], cliente('Juliana').id, diaTexto(diaMais(dias))), clientes));
// Movimento por mês (jan…dez): começo de ano fraco, fim de ano forte.
const MOVIMENTO = [-1, -1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2];

const folgas = [validarFolga({ id: diaTexto(diaMais(4)), motivo: 'Curso de nail design' })];
const bloqueios = [validarBloqueio({ id: id(), data: diaTexto(diaMais(1)), inicio_min: 15 * 60, fim_min: 16 * 60, motivo: 'Dentista' })];
const agendamentos = [];
const minutoAgora = agora.getHours() * 60 + agora.getMinutes();
const combos = [[maoPe], [esmaltacao], [mao], [pe], [alongamento], [manutencao], [mao, pe], [esmaltacao, pe]];

// Um ano de histórico até 7 dias à frente.
for (let n = -365; n <= 7; n++) {
  const dia = diaTexto(diaMais(n));
  const quantas = n === 0 ? 5 : Math.max(1, 2 + Math.floor(sortear() * 4) + MOVIMENTO[Number(dia.slice(5, 7)) - 1] - (n < -180 ? 1 : 0));
  for (let i = 0; i < quantas; i++) {
    const c = escolher(clientes);
    const escolhidos = c === cliente('Carla') ? [manutencao] : c === cliente('Juliana') ? [mao, pe] : escolher(combos);
    const itens = montarItens(escolhidos, vendas.filter((v) => v.cliente_id === c.id), agendamentos, dia);
    const duracao = somarDuracao(itens);
    const dadosAgenda = { expediente, folgas, bloqueios, agendamentos };
    const opcoes = sugerirHorarios(dia, duracao, dadosAgenda).filter((s) => s.recomendado);
    if (opcoes.length === 0) break;
    const inicio = escolher(opcoes).inicio;
    const passou = n < 0 || (n === 0 && inicio + duracao <= minutoAgora);
    const sorte = sortear();
    const status = !passou ? (sorte < 0.06 ? 'cancelado' : 'agendado') : sorte < 0.07 ? 'faltou' : sorte < 0.12 ? 'cancelado' : 'concluido';
    agendamentos.push(validarAgendamento({ id: id(), cliente_id: c.id, data: dia, inicio_min: inicio, duracao_min: duracao, itens, status,
      observacoes: sorte > 0.95 ? 'Quer testar a cor nova da coleção.' : '' }, clientes));
  }
}
// Um encaixe de hoje, depois do expediente.
agendamentos.push(validarAgendamento({ id: id(), cliente_id: cliente('Bianca').id, data: hoje, inicio_min: 19 * 60 + 15, duracao_min: 45,
  itens: montarItens([mao], [], agendamentos, hoje), status: 'agendado', encaixe: true }, clientes));

// ---------- Categorias ----------
const categorias = [];
const categoria = (nome, pai = null, orcamento = null) => {
  const c = validarCategoriaGasto({ id: id(), nome, pai_id: pai?.id ?? null, orcamento_centavos: orcamento }, categorias);
  categorias.push(c);
  return c;
};
const casa = categoria('Casa', null, 400_000);
const aluguel = categoria('Aluguel', casa);
const contas = categoria('Contas', casa);
const alimentacao = categoria('Alimentação', null, 150_000); // passa do orçamento
const mercado = categoria('Mercado', alimentacao);
const restaurante = categoria('Restaurante', alimentacao);
const transporte = categoria('Transporte');
const app = categoria('Aplicativo', transporte);
const combustivel = categoria('Combustível', transporte);
const saude = categoria('Saúde', null, 50_000);
const academia = categoria('Academia', saude);
const farmacia = categoria('Farmácia', saude);
const assinaturas = categoria('Assinaturas');
const streaming = categoria('Streaming', assinaturas);
const compras = categoria('Compras');

// ---------- Gastos ----------
const gastos = [];
const gasto = (dados) => {
  const g = validarGasto({ id: id(), descricao: '', notas: '', forma_pagamento: 'credito', categoria_id: null, ...dados }, categorias);
  gastos.push(g);
  return g;
};

// Fixos: cada um lançado nos meses `meses` (deslocamento a partir deste mês). Cobre a tela Gastos fixos.
const fixo = (dados, dia, meses) => {
  const fixoId = id();
  for (const m of meses) gasto({ ...dados, data: noMes(m, dia), fixo_id: fixoId });
};
fixo({ descricao: 'Aluguel', valor_centavos: 280_000, forma_pagamento: 'pix', categoria_id: aluguel.id }, 5, [-5, -4, -3, -2, -1]); // falta lançar este mês
fixo({ descricao: 'Condomínio', valor_centavos: 65_000, forma_pagamento: 'pix', categoria_id: casa.id }, 10, [-5, -4, -3, -2, -1, 0]); // já lançado
fixo({ descricao: 'Luz', valor_centavos: 18_990, forma_pagamento: 'debito', categoria_id: contas.id }, 12, [-3, -2, -1]);
fixo({ descricao: 'Netflix', valor_centavos: 5_590, categoria_id: streaming.id }, 15, [-5, -4, -3, -2]); // pulou o mês passado
fixo({ descricao: 'Spotify', valor_centavos: 2_190, categoria_id: streaming.id }, 18, [-4, -3, -2, -1, 0]);
fixo({ descricao: 'iCloud', valor_centavos: 1_490, categoria_id: assinaturas.id }, 28, [-2, -1]); // categoria principal
fixo({ descricao: 'Academia', valor_centavos: 12_990, forma_pagamento: 'debito', categoria_id: academia.id }, 31, [-3, -2, -1]); // dia 31: fim do mês
fixo({ descricao: 'Internet', valor_centavos: 11_990, forma_pagamento: 'debito' }, 20, [-4, -3, -2, -1]); // sem categoria
// Fixo parado: o histórico fica, sem fixo_id.
for (const m of [-5, -4, -3]) gasto({ descricao: 'Revista', valor_centavos: 2_990, categoria_id: assinaturas.id, data: noMes(m, 8) });

// Parcelados (crédito).
for (const p of parcelar(validarGasto({ id: id(), descricao: 'Televisão', valor_centavos: 359_990, forma_pagamento: 'credito',
  categoria_id: compras.id, data: noMes(-3, 22), notas: 'Loja do shopping' }, categorias), 10)) gasto(p);
for (const p of parcelar(validarGasto({ id: id(), descricao: 'Tênis de corrida', valor_centavos: 49_900, forma_pagamento: 'credito',
  categoria_id: saude.id, data: noMes(-1, 3) }, categorias), 3)) gasto(p);

// Do dia a dia: 6 meses até hoje.
const avulsos = [
  { descricao: 'Mercado', categoria_id: mercado.id, min: 8_000, max: 45_000, vezes: 5 },
  { descricao: '', categoria_id: restaurante.id, min: 3_500, max: 18_000, vezes: 6 },
  { descricao: 'Uber', categoria_id: app.id, min: 1_500, max: 6_500, vezes: 8 },
  { descricao: 'Posto', categoria_id: combustivel.id, min: 15_000, max: 30_000, vezes: 2 },
  { descricao: 'Farmácia', categoria_id: farmacia.id, min: 2_000, max: 12_000, vezes: 2 },
  { descricao: 'Padaria', categoria_id: alimentacao.id, min: 1_200, max: 4_000, vezes: 3 },
];
for (let m = -5; m <= 0; m++) {
  const ultimoDia = m === 0 ? agora.getDate() : 28;
  for (const a of avulsos) {
    for (let i = 0; i < a.vezes; i++) {
      gasto({
        descricao: a.descricao, categoria_id: a.categoria_id, data: noMes(m, 1 + Math.floor(sortear() * ultimoDia)),
        valor_centavos: a.min + Math.floor(sortear() * (a.max - a.min)), forma_pagamento: escolher(['debito', 'credito', 'credito', 'pix']),
      });
    }
  }
}
gasto({ descricao: 'Esmaltes da coleção nova', valor_centavos: 15_000, data: hoje, forma_pagamento: 'pix' }); // sem categoria
gasto({ descricao: 'Lançado errado', valor_centavos: 999, data: hoje }).deleted_at = new Date().toISOString(); // excluído

const dados = {
  clientes, servicos, pacotes, pacotes_clientes: vendas, agendamentos, bloqueios, folgas, configuracoes: [expediente],
  gastos, categorias_gastos: categorias,
};
await writeFile(saida, await criptografarBackup(dados, frase));
console.log(`${saida}: ${clientes.length} clientes, ${servicos.length} serviços, ${pacotes.length} pacotes, ${vendas.length} vendas, `
  + `${agendamentos.length} atendimentos, ${categorias.length} categorias, ${gastos.length} gastos. Frase-senha: ${frase}`);
