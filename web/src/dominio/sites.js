// Domínio usado para buscar o ícone do site ("https://www.itau.com.br/x" → "itau.com.br").
export function dominioDoSite(site) {
  const texto = String(site ?? '').trim();
  if (!texto) return null;
  try {
    const { hostname } = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(texto) ? texto : `https://${texto}`);
    const dominio = hostname.toLowerCase().replace(/^www\./, '');
    return /^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(dominio) ? dominio : null;
  } catch {
    return null;
  }
}
