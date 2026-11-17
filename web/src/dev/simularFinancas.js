// Gastos fictícios para testar os relatórios — só no `npm run dev` (main.jsx carrega com ?mock).
//   http://localhost:5173/?mock          → recria 12 meses de gastos até hoje
//   http://localhost:5173/?mock=limpar   → apaga só o que foi criado aqui
// Tudo o que é fictício tem id começando com "ffffffff-"; os dados reais não são tocados.
import { listar, apagar } from '../servicos/bancoLocal.js';
import { salvarCategoriaGasto, salvarGasto } from '../servicos/api.js';

const PREFIXO = 'ffffffff-';
const idFicticio = () => PREFIXO + crypto.randomUUID().slice(9);
const ficticio = (r) => r.id.startsWith(PREFIXO);

const ARVORE = {
  Casa: ['Aluguel', 'Luz', 'Internet', 'Condomínio'],
  Mercado: ['Supermercado', 'Feira', 'Padaria'],
  Transporte: ['Combustível', 'Uber', 'Estacionamento'],
  Saídas: ['Restaurantes', 'Streaming', 'Viagens'],
  Saúde: ['Farmácia', 'Consultas'],
  Trabalho: [],
};

export async function simularFinancas(soLimpar) {
  for (const g of (await listar('gastos')).filter(ficticio)) await apagar('gastos', g.id);
  for (const c of (await listar('categorias_gastos')).filter(ficticio)) await apagar('categorias_gastos', c.id);
  if (soLimpar) return;

  // Sorteio com semente fixa: recriar gera os mesmos valores.
  let semente = 20261116;
  const sortear = () => {
    semente = (semente * 1664525 + 1013904223) % 2 ** 32;
    return semente / 2 ** 32;
  };
  const entre = (min, max) => min + sortear() * (max - min);
  const escolher = (lista) => lista[Math.floor(sortear() * lista.length)];
  const vezes = (min, max, fazer) => {
    for (let i = Math.round(entre(min, max)); i > 0; i -= 1) fazer();
  };
  const diaQualquer = () => Math.ceil(entre(0, 28));

  const agora = new Date().toISOString();
  const cat = {};
  for (const [raiz, filhas] of Object.entries(ARVORE)) {
    cat[raiz] = idFicticio();
    await salvarCategoriaGasto({ id: cat[raiz], nome: raiz, pai_id: null, updated_at: agora });
    for (const filha of filhas) {
      cat[filha] = idFicticio();
      await salvarCategoriaGasto({ id: cat[filha], nome: filha, pai_id: cat[raiz], updated_at: agora });
    }
  }

  const hoje = new Date();
  const dois = (n) => String(n).padStart(2, '0');
  const gastos = [];
  const gasto = (ano, mes, dia, descricao, reais, forma, categoria, notas = '') => {
    const data = new Date(ano, mes, dia);
    if (data > hoje || data.getMonth() !== mes) return; // nada no futuro nem em dia inexistente
    gastos.push({
      id: idFicticio(),
      descricao,
      valor_centavos: Math.round(reais * 100),
      data: `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`,
      forma_pagamento: forma,
      categoria_id: categoria ? cat[categoria] : null,
      notas,
      updated_at: new Date(data.getTime() + gastos.length).toISOString(),
    });
  };

  for (let m = 11; m >= 0; m -= 1) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - m, 1);
    const [a, mes] = [base.getFullYear(), base.getMonth()];
    const dezembro = mes === 11;

    // Fixos do mês
    gasto(a, mes, 5, 'Aluguel', 1850, 'pix', 'Aluguel');
    gasto(a, mes, 8, 'Condomínio', 620, 'pix', 'Condomínio');
    gasto(a, mes, 10, 'Conta de luz', entre(140, 290), 'debito', 'Luz', mes >= 9 || mes <= 1 ? 'Ar-condicionado ligado' : '');
    gasto(a, mes, 15, 'Internet fibra', 119.9, 'credito', 'Internet');
    gasto(a, mes, 12, 'Streaming', 55.9, 'credito', 'Streaming');

    // Variáveis
    vezes(3, 5, () => gasto(a, mes, diaQualquer(), 'Compra do mês', entre(120, dezembro ? 780 : 480), escolher(['credito', 'debito']), 'Supermercado'));
    vezes(2, 4, () => gasto(a, mes, diaQualquer(), 'Feira', entre(40, 110), 'pix', 'Feira'));
    vezes(4, 8, () => gasto(a, mes, diaQualquer(), '', entre(9, 32), 'pix', 'Padaria'));
    vezes(2, 3, () => gasto(a, mes, diaQualquer(), 'Posto', entre(180, 280), 'debito', 'Combustível'));
    vezes(4, 9, () => gasto(a, mes, diaQualquer(), 'Uber', entre(16, 48), escolher(['credito', 'pix']), 'Uber'));
    vezes(1, 4, () => gasto(a, mes, diaQualquer(), 'Estacionamento', entre(15, 40), 'credito', 'Estacionamento'));
    vezes(3, dezembro ? 9 : 6, () => gasto(a, mes, diaQualquer(), escolher(['Almoço', 'Jantar', 'Café', 'Happy hour']), entre(35, 240), 'credito', 'Restaurantes'));
    vezes(1, 2, () => gasto(a, mes, diaQualquer(), 'Farmácia', entre(25, 140), escolher(['debito', 'pix']), 'Farmácia'));
    vezes(0, 1, () => gasto(a, mes, diaQualquer(), 'Consulta', entre(250, 450), 'pix', 'Consultas', 'Pedir reembolso'));
    vezes(0, 2, () => gasto(a, mes, diaQualquer(), escolher(['Material de escritório', 'Curso online', 'Livro']), entre(40, 380), 'credito', 'Trabalho'));
    vezes(1, 3, () => gasto(a, mes, diaQualquer(), escolher(['Presente', 'Cabeleireiro', 'Roupa', 'Lavanderia']), entre(50, 320), escolher(['credito', 'pix']), null));
    if (mes === 6 || dezembro) gasto(a, mes, 20, 'Hotel e passagens', entre(1800, 3500), 'credito', 'Viagens', 'Parcelado em 6x no cartão');
  }

  for (const g of gastos) await salvarGasto(g);
  console.info(`Mock: ${Object.keys(cat).length} categorias e ${gastos.length} gastos fictícios.`);
}
