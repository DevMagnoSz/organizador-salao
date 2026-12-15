// Valores em centavos e datas como dia do calendário 'AAAA-MM-DD' (sem fuso). Funções puras.

const dois = (n) => String(n).padStart(2, '0');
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
