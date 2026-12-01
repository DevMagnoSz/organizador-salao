// Massa de dados para testar o app: gera um backup criptografado para restaurar em Ajustes → Restaurar.
// Datas relativas a hoje, então a massa fica sempre "atual".
// Uso: node scripts/gerar-massa.mjs [arquivo de saída] [frase-senha]
//      (padrão: massa-de-dados.json e a frase "massa-de-testes")
import { writeFile } from 'node:fs/promises';
import { criptografarBackup } from '../web/src/dominio/backup.js';
import { parcelar, somarMeses } from '../web/src/dominio/parcelas.js';
import {
  validarAtividade, validarCategoriaGasto, validarGasto, validarGrupoSenhas, validarSenha,
} from '../web/src/dominio/validacao.js';

const [saida = 'massa-de-dados.json', frase = 'massa-de-testes'] = process.argv.slice(2);
const id = () => crypto.randomUUID();
const dois = (n) => String(n).padStart(2, '0');
const agora = new Date();
const hoje = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
const diaMais = (n) => { const d = new Date(agora); d.setDate(d.getDate() + n); return d; };
const iso = (dia, hora = 0, minuto = 0) => new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), hora, minuto).toISOString();
const diaTexto = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
// Dia `dia` do mês deslocado em `meses` a partir deste (limitado ao fim do mês).
const noMes = (meses, dia) => somarMeses(`${hoje.slice(0, 8)}${dois(dia)}`, meses);

// Sorteio com semente: a mesma massa a cada execução (menos os ids).
let semente = 42;
const sortear = () => ((semente = (semente * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const escolher = (lista) => lista[Math.floor(sortear() * lista.length)];

// ---------- Atividades ----------
const ativ = (dados) => validarAtividade({ id: id(), descricao: '', cor: 'padrao', ...dados });
const horaCheia = agora.getHours();
const atividades = [
  ativ({ titulo: 'Café com a equipe', inicio: iso(agora, 8), fim: iso(agora, 8, 30), cor: 'ambar' }),
  ativ({ titulo: 'Reunião de resultados', descricao: 'Pauta: fechamento do trimestre\nhttps://meet.google.com/abc-defg-hij',
    inicio: iso(agora, Math.min(horaCheia + 1, 22)), fim: iso(agora, Math.min(horaCheia + 2, 23)), cor: 'azul' }),
  ativ({ titulo: '1:1 com a diretoria', descricao: 'https://zoom.us/j/123456789', inicio: iso(agora, Math.min(horaCheia + 1, 22), 30),
    fim: iso(agora, Math.min(horaCheia + 2, 23), 30), cor: 'petroleo' }), // conflita com a anterior
  ativ({ titulo: 'Academia', inicio: iso(agora, 19), fim: iso(agora, 20), cor: 'grafite' }),
  ativ({ titulo: 'Aniversário da Ana', inicio: iso(agora), dia_inteiro: true, cor: 'terracota' }),
  ativ({ titulo: 'Entregar relatório', inicio: iso(diaMais(1), 10), fim: iso(diaMais(1), 11) }),
  ativ({ titulo: 'Dentista', descricao: 'Dra. Paula — Av. Paulista, 1000', inicio: iso(diaMais(3), 14), fim: iso(diaMais(3), 15), cor: 'petroleo' }),
  ativ({ titulo: 'Feriado', inicio: iso(diaMais(6)), dia_inteiro: true, cor: 'grafite' }),
  ativ({ titulo: 'Viagem a trabalho', inicio: iso(diaMais(12), 7), fim: iso(diaMais(12), 9), cor: 'azul' }),
  ativ({ titulo: 'Comprar presente de Natal' }),
  ativ({ titulo: 'Ler contrato do fornecedor', descricao: 'Sem pressa' }),
  ativ({ titulo: 'Daily', descricao: 'https://teams.microsoft.com/l/meetup-join/daily', inicio: iso(diaMais(-30), 9, 30),
    fim: iso(diaMais(-30), 9, 45), repeticao: 'diasuteis', excecoes: [diaTexto(diaMais(2))], cor: 'azul' }),
  ativ({ titulo: 'Tomar vitamina', inicio: iso(diaMais(-10), 7), repeticao: 'diaria', cor: 'ambar' }),
  ativ({ titulo: 'Inglês', inicio: iso(diaMais(-14), 18), fim: iso(diaMais(-14), 19), repeticao: 'semanal', cor: 'petroleo' }),
  ativ({ titulo: 'Fechar o mês', inicio: iso(new Date(2026, 0, 31), 17), fim: iso(new Date(2026, 0, 31), 18), repeticao: 'mensal' }),
  ativ({ titulo: 'Workshop de liderança', inicio: iso(diaMais(-20), 9), fim: iso(diaMais(-20), 17), cor: 'terracota' }),
  ativ({ titulo: 'Revisão do orçamento', inicio: iso(diaMais(-8), 15), fim: iso(diaMais(-8), 16) }),
];
atividades.push({ ...ativ({ titulo: 'Reunião cancelada', inicio: iso(diaMais(2), 11) }), deleted_at: new Date().toISOString() });

// ---------- Senhas ----------
const grupos = [];
for (const nome of ['Trabalho', 'Pessoal', 'Bancos']) grupos.push(validarGrupoSenhas({ id: id(), nome }, grupos));
const grupo = (nome) => grupos.find((g) => g.nome === nome).id;
const senha = (dados) => validarSenha({ id: id(), tipo: 'conta', usuario: '', senha: '', site: '', notas: '', ...dados }, grupos);
const senhas = [
  senha({ titulo: 'Gmail', usuario: 'ana@gmail.com', senha: 'V3rde!Mar#2026', site: 'gmail.com', segredo_2fa: 'JBSWY3DPEHPK3PXP', grupo_id: grupo('Pessoal') }),
  senha({ titulo: 'GitHub', usuario: 'ana', senha: 'Tq9$xL2!pWz7', site: 'github.com', segredo_2fa: 'KRSXG5CTMVRXEZLU', grupo_id: grupo('Trabalho') }),
  senha({ titulo: 'Intranet', usuario: 'ana.s', senha: '123456', site: 'intranet.exemplo.com.br', grupo_id: grupo('Trabalho') }), // fraca
  senha({ titulo: 'Nubank', usuario: '000.000.000-00', senha: 'Repetida@2025', site: 'nubank.com.br', grupo_id: grupo('Bancos') }),
  senha({ titulo: 'Itaú', usuario: 'ag 0001 cc 12345-6', senha: 'Repetida@2025', site: 'itau.com.br', grupo_id: grupo('Bancos') }), // repetida
  senha({ titulo: 'netflix.com', usuario: 'ana@gmail.com', senha: 'Filmes&Series99' }), // ícone pelo nome
  senha({ titulo: 'Amazon', usuario: 'ana@gmail.com', senha: 'Compr4s!Online' }), // sem site: inicial
  senha({ tipo: 'wifi', titulo: 'Casa 5G', senha: 'wifi-da-casa-2026' }),
  senha({ tipo: 'nota', titulo: 'Códigos de recuperação', notas: 'Gmail: 1234-5678\nGitHub: abcd-efgh' }),
];
senhas.push({ ...senha({ titulo: 'Conta antiga', usuario: 'ana', senha: 'velha123' }),
  deleted_at: new Date(Date.now() - 5 * 86_400_000).toISOString() }); // em Apagadas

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
gasto({ descricao: 'Presente', valor_centavos: 15_000, data: hoje, forma_pagamento: 'pix', notas: 'Aniversário da Ana' }); // sem categoria
gasto({ descricao: 'Lançado errado', valor_centavos: 999, data: hoje }).deleted_at = new Date().toISOString(); // excluído

const dados = { atividades, senhas, grupos_senhas: grupos, gastos, categorias_gastos: categorias };
await writeFile(saida, await criptografarBackup(dados, frase));
console.log(`${saida}: ${atividades.length} atividades, ${senhas.length} senhas, ${grupos.length} grupos, `
  + `${categorias.length} categorias, ${gastos.length} gastos (8 fixos). Frase-senha: ${frase}`);
