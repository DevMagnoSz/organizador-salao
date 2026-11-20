import { useEffect, useState } from 'react';
import { exportarTudo, substituirTudo, protegerArmazenamento } from '../servicos/bancoLocal.js';
import { criptografarBackup, descriptografarBackup } from '../dominio/backup.js';
import { compartilharArquivo } from '../servicos/compartilharArquivo.js';

const CHAVE_ULTIMO = 'agenda.ultimoBackup'; // preferência do aparelho
const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;

function lerUltimo() {
  try { return localStorage.getItem(CHAVE_ULTIMO); } catch { return null; }
}

// Backup em arquivo (fica no app Arquivos / iCloud Drive) e proteção do armazenamento do aparelho.
export function useBackup() {
  const [ultimoBackup, setUltimoBackup] = useState(lerUltimo);
  const [protegido, setProtegido] = useState(null); // null = ainda não sabe

  useEffect(() => { protegerArmazenamento().then(setProtegido, () => setProtegido(false)); }, []);

  // Gera o arquivo; salvar fica num segundo toque (o iOS só abre o Compartilhar logo após um toque).
  async function gerarArquivo(frase) {
    const texto = await criptografarBackup(await exportarTudo(), frase);
    const dia = new Date().toLocaleDateString('sv'); // AAAA-MM-DD no fuso do aparelho
    return new File([texto], `agenda-backup-${dia}.json`, { type: 'application/json' });
  }

  async function salvarArquivo(arquivo) {
    if (!(await compartilharArquivo(arquivo))) return false; // fechou o Compartilhar sem salvar
    const agora = new Date().toISOString();
    try { localStorage.setItem(CHAVE_ULTIMO, agora); } catch { /* sem localStorage: só não lembra a data */ }
    setUltimoBackup(agora);
    return true;
  }

  // Substitui todos os dados do aparelho pelos do arquivo e reabre o app.
  async function restaurar(arquivo, frase) {
    await substituirTudo(await descriptografarBackup(await arquivo.text(), frase));
    location.reload();
  }

  const atrasado = !ultimoBackup || Date.now() - Date.parse(ultimoBackup) > TRINTA_DIAS_MS;

  return { ultimoBackup, atrasado, protegido, gerarArquivo, salvarArquivo, restaurar };
}
