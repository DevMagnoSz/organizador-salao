// Recepção ao abrir o app: cumprimento conforme o período do dia (horário local).
// O nome é sempre "Ana" (pedido da usuária); `nome` só existe para os testes.

export const NOME = 'Ana';
const NOME_COMPLETO = 'Ana';

const PERIODOS = [
  // De madrugada a bronca é com o nome completo.
  { id: 'madrugada', ate: 5, titulo: 'Boa madrugada', subtitulo: () => `Vai dormir, ${NOME_COMPLETO}!`, emoji: '😡' },
  { id: 'manha', ate: 12, titulo: 'Bom dia', subtitulo: () => 'Bom dia, flor do dia!', emoji: '🌻' },
  { id: 'tarde', ate: 18, titulo: 'Boa tarde', subtitulo: () => 'Bora fazer essa tarde render!', emoji: '😎' },
  { id: 'noite', ate: 24, titulo: 'Boa noite', subtitulo: () => 'Hora de desacelerar e descansar.', emoji: '🌙' },
];

export function saudacaoPara(data, nome = NOME) {
  const limpo = nome.trim();
  const periodo = PERIODOS.find((p) => data.getHours() < p.ate);
  return {
    periodo: periodo.id,
    titulo: limpo ? `${periodo.titulo}, ${limpo}` : periodo.titulo,
    subtitulo: periodo.subtitulo(limpo),
    emoji: periodo.emoji,
  };
}
