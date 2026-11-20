// Abre o Compartilhar do iOS com o arquivo (Salvar em Arquivos, Calendário…). Sem suporte, baixa.
// Precisa vir logo após um toque. Devolve false se a usuária fechou o Compartilhar sem escolher.
export async function compartilharArquivo(arquivo) {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
    } catch (erro) {
      if (erro.name === 'AbortError') return false;
      throw erro;
    }
    return true;
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(arquivo), download: arquivo.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}
