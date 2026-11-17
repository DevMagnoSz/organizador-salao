// Código de verificação em duas etapas (TOTP, RFC 6238): HMAC-SHA1, 30 s, 6 dígitos.

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PERIODO = 30;
const MENSAGEM_INVALIDA = 'Chave de verificação inválida.';

export function decodificarBase32(texto) {
  const limpo = String(texto).replace(/[\s=]/g, '').toUpperCase();
  const bytes = [];
  let acumulado = 0;
  let bits = 0;
  for (const letra of limpo) {
    const valor = ALFABETO.indexOf(letra);
    if (valor < 0) throw new Error(MENSAGEM_INVALIDA);
    acumulado = (acumulado << 5) | valor;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acumulado >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

// Aceita base32 puro ou URI otpauth://totp/...?secret=XXX; devolve base32 normalizado.
export function lerSegredo(texto) {
  let bruto = String(texto ?? '').trim();
  if (/^otpauth:/i.test(bruto)) {
    try {
      bruto = new URL(bruto).searchParams.get('secret') ?? '';
    } catch {
      throw new Error(MENSAGEM_INVALIDA);
    }
  }
  const segredo = bruto.replace(/[\s=]/g, '').toUpperCase();
  if (!decodificarBase32(segredo).length) throw new Error(MENSAGEM_INVALIDA);
  return segredo;
}

export async function gerarCodigo(segredo, instante = Date.now()) {
  const { subtle } = globalThis.crypto;
  const chave = await subtle.importKey(
    'raw', decodificarBase32(segredo), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'],
  );
  const contador = BigInt(Math.floor(instante / 1000 / PERIODO));
  const mensagem = new ArrayBuffer(8);
  new DataView(mensagem).setBigUint64(0, contador);
  const h = new DataView(await subtle.sign('HMAC', chave, mensagem));
  const deslocamento = h.getUint8(19) & 0x0f;
  const numero = h.getUint32(deslocamento) & 0x7fffffff;
  return String(numero % 1_000_000).padStart(6, '0');
}

export function segundosRestantes(instante = Date.now()) {
  return PERIODO - (Math.floor(instante / 1000) % PERIODO);
}
