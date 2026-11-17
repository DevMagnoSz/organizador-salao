// Senha forte no estilo do iPhone: três grupos de 6 caracteres (ex.: xocpyz-6bivqa-jemxuF).

const MINUSCULAS = 'abcdefghijklmnopqrstuvwxyz';
const DIGITOS = '0123456789';

// Inteiro uniforme em [0, limite) sem viés de módulo.
function sortear(limite) {
  const teto = Math.floor(0x100000000 / limite) * limite;
  const x = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(x); while (x[0] >= teto);
  return x[0] % limite;
}

const sortearDe = (alfabeto) => alfabeto[sortear(alfabeto.length)];

export function gerarSenhaForte() {
  const letras = Array.from({ length: 18 }, () => sortearDe(MINUSCULAS));
  const posicaoMaiuscula = sortear(18);
  let posicaoDigito;
  do posicaoDigito = sortear(18); while (posicaoDigito === posicaoMaiuscula);
  letras[posicaoMaiuscula] = letras[posicaoMaiuscula].toUpperCase();
  letras[posicaoDigito] = sortearDe(DIGITOS);
  const texto = letras.join('');
  return `${texto.slice(0, 6)}-${texto.slice(6, 12)}-${texto.slice(12)}`;
}
