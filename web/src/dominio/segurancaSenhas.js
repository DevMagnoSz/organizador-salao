// Avisos de segurança sobre as senhas guardadas. Funções puras.

const COMUNS = new Set(['123456', '12345678', '123456789', 'senha', 'senha123', 'password', 'qwerty', 'abc123', '111111', '000000']);

function ehFraca(senha) {
  if (senha.length < 8 || COMUNS.has(senha.toLowerCase())) return true;
  const tipos = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((r) => r.test(senha)).length;
  return senha.length < 12 && tipos < 3;
}

// Map id → motivos ('fraca', 'repetida'); só entram credenciais com algum problema.
export function problemasDeSeguranca(credenciais) {
  const comSenha = credenciais.filter((c) => !c.deleted_at && c.senha);
  const usos = new Map();
  for (const c of comSenha) usos.set(c.senha, (usos.get(c.senha) ?? 0) + 1);

  const problemas = new Map();
  for (const c of comSenha) {
    const motivos = [];
    if (ehFraca(c.senha)) motivos.push('fraca');
    if (usos.get(c.senha) > 1) motivos.push('repetida');
    if (motivos.length) problemas.set(c.id, motivos);
  }
  return problemas;
}

export function descreverProblemas(motivos) {
  return `Senha ${motivos.join(' e ')}`;
}
