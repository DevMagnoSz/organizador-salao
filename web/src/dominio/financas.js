// Gastos: valores em centavos, datas como dia do calendário 'AAAA-MM-DD' (sem fuso), agrupamentos. Funções puras.

export const FORMAS_PAGAMENTO = [
  { id: 'debito', nome: 'Débito' },
  { id: 'credito', nome: 'Crédito' },
  { id: 'pix', nome: 'Pix' },
];

export const SEM_CATEGORIA = 'sem-categoria';
const NOME_SEM_CATEGORIA = 'Sem categoria';

const dois = (n) => String(n).padStart(2, '0');
const ordemNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const paraTexto = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
// 'AAAA-MM' ou 'AAAA-MM-DD' → Date local (nunca new Date(texto), que vira UTC).
const paraData = (texto) => {
  const [ano, mes, dia = 1] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
};

const formatoValor = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const formatoMesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const formatoDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });

// Vírgula é decimal, ponto é milhar. Inválido → null.
export function paraCentavos(texto) {
  let limpo = String(texto ?? '').replace(/^\s*R\$/, '').trim();
  // Teclado em inglês: "12.5" / "12.50" — ponto com 1 ou 2 casas só pode ser decimal.
  if (/^\d+\.\d{1,2}$/.test(limpo)) limpo = limpo.replace('.', ',');
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(limpo)) return null;
  const [inteiro, decimais = ''] = limpo.replace(/\./g, '').split(',');
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
}

export function textoDeCentavos(centavos) {
  return `${Math.floor(centavos / 100)},${dois(centavos % 100)}`;
}

export function formatarValor(centavos) {
  return formatoValor.format(centavos / 100);
}

export function hojeLocal(agora = new Date()) {
  return paraTexto(agora);
}

export function chaveMes(data) {
  return data.slice(0, 7);
}

export function deslocarMes(mes, delta) {
  const d = paraData(mes);
  return paraTexto(new Date(d.getFullYear(), d.getMonth() + delta, 1)).slice(0, 7);
}

export function nomeMes(mes) {
  return maiuscula(formatoMes.format(paraData(mes)));
}

export function nomeMesCurto(mes) {
  return formatoMesCurto.format(paraData(mes)).replace('.', '');
}

export function rotuloDia(data, hoje = hojeLocal()) {
  if (data === hoje) return 'Hoje';
  const h = paraData(hoje);
  if (data === paraTexto(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1))) return 'Ontem';
  return maiuscula(formatoDia.format(paraData(data)));
}

export function noPeriodo(gastos, periodo) {
  return gastos.filter((g) => !g.deleted_at && g.data.startsWith(periodo));
}

export function total(gastos) {
  return gastos.reduce((soma, g) => soma + g.valor_centavos, 0);
}

export function raizDe(categoriaId, categorias) {
  const c = categorias.find((x) => x.id === categoriaId);
  if (!c) return null;
  if (!c.pai_id) return c.id;
  return categorias.some((x) => x.id === c.pai_id) ? c.pai_id : null;
}

export function raizes(categorias) {
  return categorias.filter((c) => !c.pai_id).sort(ordemNome);
}

export function subcategoriasDe(raizId, categorias) {
  return categorias.filter((c) => c.pai_id === raizId).sort(ordemNome);
}

export function nomeCategoria(id, categorias) {
  const c = categorias.find((x) => x.id === id);
  if (!c) return NOME_SEM_CATEGORIA;
  const pai = c.pai_id && categorias.find((x) => x.id === c.pai_id);
  return pai ? `${pai.nome} › ${c.nome}` : c.nome;
}

export function daCategoria(gastos, raizId, categorias) {
  return gastos.filter((g) => (raizDe(g.categoria_id, categorias) ?? SEM_CATEGORIA) === raizId);
}

const porTotalDesc = (a, b) => b.total - a.total || ordemNome(a, b);

// Soma por chave; `descrever` devolve { chave, nome } de cada gasto.
function somarPor(gastos, descrever) {
  const grupos = new Map();
  for (const g of gastos) {
    const { chave, nome } = descrever(g);
    const grupo = grupos.get(chave) ?? { chave, nome, total: 0, quantidade: 0 };
    grupo.total += g.valor_centavos;
    grupo.quantidade += 1;
    grupos.set(chave, grupo);
  }
  return grupos;
}

// Um item por dia (periodo 'AAAA-MM') ou por mês (periodo 'AAAA'), inclusive os zerados.
function itensDoPeriodo(periodo) {
  if (periodo.length === 7) {
    const dias = new Date(Number(periodo.slice(0, 4)), Number(periodo.slice(5)), 0).getDate();
    return Array.from({ length: dias }, (_, i) => ({ chave: `${periodo}-${dois(i + 1)}`, nome: String(i + 1) }));
  }
  return Array.from({ length: 12 }, (_, i) => {
    const chave = `${periodo}-${dois(i + 1)}`;
    return { chave, nome: nomeMesCurto(chave) };
  });
}

// Não filtra por período: quem chama passa os gastos já filtrados (noPeriodo).
export function agrupar(gastos, por, categorias, periodo) {
  if (por === 'tempo') {
    const itens = itensDoPeriodo(periodo);
    const tamanho = periodo.length === 7 ? 10 : 7;
    const somas = somarPor(gastos, (g) => ({ chave: g.data.slice(0, tamanho), nome: '' }));
    return itens.map((i) => ({ ...i, total: somas.get(i.chave)?.total ?? 0, quantidade: somas.get(i.chave)?.quantidade ?? 0 }));
  }
  const semCategoria = { chave: SEM_CATEGORIA, nome: NOME_SEM_CATEGORIA };
  const descrever = {
    categoria: (g) => {
      const raiz = raizDe(g.categoria_id, categorias);
      return raiz ? { chave: raiz, nome: nomeCategoria(raiz, categorias) } : semCategoria;
    },
    subcategoria: (g) => (raizDe(g.categoria_id, categorias)
      ? { chave: g.categoria_id, nome: nomeCategoria(g.categoria_id, categorias) }
      : semCategoria),
    forma: (g) => ({ chave: g.forma_pagamento, nome: FORMAS_PAGAMENTO.find((f) => f.id === g.forma_pagamento)?.nome ?? g.forma_pagamento }),
  }[por];
  return [...somarPor(gastos, descrever).values()].sort(porTotalDesc);
}

export function porDia(gastos) {
  const dias = new Map();
  for (const g of gastos) dias.set(g.data, [...(dias.get(g.data) ?? []), g]);
  return [...dias]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([data, lista]) => ({
      data,
      total: total(lista),
      gastos: lista.sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    }));
}

// Categorias (ou subcategorias) com mais gastos, para o topo do seletor no formulário.
export function maisUsadas(gastos, categorias, limite = 3) {
  const contagem = new Map();
  for (const g of gastos) if (g.categoria_id) contagem.set(g.categoria_id, (contagem.get(g.categoria_id) ?? 0) + 1);
  return categorias
    .filter((c) => contagem.has(c.id))
    .sort((a, b) => contagem.get(b.id) - contagem.get(a.id) || ordemNome(a, b))
    .slice(0, limite);
}
