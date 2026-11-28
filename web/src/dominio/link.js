// Primeiro endereço http(s) de um texto (link da reunião na descrição), sem a pontuação colada no fim.
export function primeiroLink(texto) {
  const achado = texto?.match(/https?:\/\/[^\s<>"']+/i);
  return achado ? achado[0].replace(/[).,;:!?]+$/, '') : null;
}
