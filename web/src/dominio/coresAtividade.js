// Cor da atividade: id guardado no campo `cor`; os valores ficam nos tokens --cor-atividade-<id>.
export const CORES = [
  { id: 'padrao', nome: 'Padrão' },
  { id: 'azul', nome: 'Azul' },
  { id: 'petroleo', nome: 'Petróleo' },
  { id: 'ambar', nome: 'Âmbar' },
  { id: 'terracota', nome: 'Terracota' },
  { id: 'grafite', nome: 'Grafite' },
];

export function corDaAtividade(atividade) {
  return CORES.some(({ id }) => id === atividade?.cor) ? atividade.cor : 'padrao';
}
