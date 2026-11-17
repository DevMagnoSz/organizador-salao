import { useEffect, useState } from 'react';
import { exportarTudo, substituirTudo, protegerArmazenamento } from '../servicos/bancoLocal.js';
import { criptografarBackup, descriptografarBackup } from '../dominio/backup.js';

const CHAVE_ULTIMO = 'agenda.ultimoBackup'; // preferência do aparelho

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
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
      } catch (erro) {
        if (erro.name === 'AbortError') return false; // fechou o Compartilhar sem salvar
        throw erro;
      }
    } else {
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(arquivo), download: arquivo.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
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

  return { ultimoBackup, protegido, gerarArquivo, salvarArquivo, restaurar };
}
