// Arquivo de backup: JSON → gzip → AES-GCM com chave derivada da frase-senha (PBKDF2).
// O arquivo leva senhas, então nunca sai sem criptografia. Só usa WebCrypto (iPhone e Node 22).
const ITERACOES = 600_000;
const FORMATO = 'organizador-backup';

// Em blocos: espalhar um arquivo grande de uma vez estoura a pilha.
function paraBase64(bytes) {
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}
const deBase64 = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

async function passarPor(bytes, transformacao) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(transformacao)).arrayBuffer());
}

async function derivarChave(frase, sal) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(frase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: sal, iterations: ITERACOES, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

export async function criptografarBackup(dados, frase) {
  if (!frase) throw new Error('Digite uma frase-senha.');
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const comprimido = await passarPor(new TextEncoder().encode(JSON.stringify(dados)), new CompressionStream('gzip'));
  const cifrado = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derivarChave(frase, sal), comprimido);
  return JSON.stringify({
    formato: FORMATO, versao: 1, criado_em: new Date().toISOString(),
    sal: paraBase64(sal), iv: paraBase64(iv), dados: paraBase64(new Uint8Array(cifrado)),
  });
}

export async function descriptografarBackup(texto, frase) {
  let envelope;
  try { envelope = JSON.parse(texto); } catch { envelope = null; }
  if (envelope?.formato !== FORMATO || envelope.versao !== 1) throw new Error('Este arquivo não é um backup do app.');
  let aberto;
  try {
    const chave = await derivarChave(frase, deBase64(envelope.sal));
    aberto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deBase64(envelope.iv) }, chave, deBase64(envelope.dados));
  } catch {
    throw new Error('Frase-senha incorreta.');
  }
  const json = await passarPor(new Uint8Array(aberto), new DecompressionStream('gzip'));
  return JSON.parse(new TextDecoder().decode(json));
}
