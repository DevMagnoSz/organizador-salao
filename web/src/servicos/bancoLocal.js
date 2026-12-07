// IndexedDB nativo (sem Dexie: menos código baixado e na memória). Uma tabela por tipo de registro, chave "id".
// ponytail: listar() lê a tabela inteira; com dezenas de milhares de registros, trocar por índice e cursor.
const NOME = 'organizador';
// Tabelas que o app usa (e que vão no backup). As antigas (atividades, senhas, grupos_senhas) continuam
// no aparelho de quem já usava a versão anterior, mas o app não lê nem copia mais.
export const TABELAS = [
  'clientes', 'servicos', 'pacotes', 'pacotes_clientes', 'agendamentos', 'bloqueios', 'folgas', 'configuracoes',
  'gastos', 'categorias_gastos',
];

let aberto;
function abrir() {
  aberto ??= new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(NOME, 2);
    // Nova tabela numa versão futura: incluir em TABELAS e subir a versão do open(). Só cria o que falta;
    // nunca apagar tabela aqui — é onde ficam os dados da usuária.
    pedido.onupgradeneeded = () => {
      const banco = pedido.result;
      for (const tabela of TABELAS) {
        if (!banco.objectStoreNames.contains(tabela)) banco.createObjectStore(tabela, { keyPath: 'id' });
      }
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => { aberto = null; rejeitar(pedido.error); };
  });
  return aberto;
}

// Roda fn(lojas) numa transação e resolve quando ela termina (tudo grava ou nada grava).
async function transacao(tabelas, modo, fn) {
  const banco = await abrir();
  return new Promise((resolver, rejeitar) => {
    const tx = banco.transaction(tabelas, modo);
    const lojas = Object.fromEntries(tabelas.map((t) => [t, tx.objectStore(t)]));
    let resultado;
    let retorno;
    try { retorno = fn(lojas); } catch (erro) { tx.abort(); return rejeitar(erro); }
    Promise.resolve(retorno).then((r) => { resultado = r; }, (e) => { tx.abort(); rejeitar(e); });
    tx.oncomplete = () => resolver(resultado);
    tx.onerror = tx.onabort = () => rejeitar(tx.error ?? new Error('Não foi possível gravar no aparelho.'));
  });
}

const comoPromessa = (pedido) => new Promise((resolver, rejeitar) => {
  pedido.onsuccess = () => resolver(pedido.result);
  pedido.onerror = () => rejeitar(pedido.error);
});

export const listar = (tabela) => transacao([tabela], 'readonly', (l) => comoPromessa(l[tabela].getAll()));

export const ler = (tabela, id) => transacao([tabela], 'readonly', (l) => comoPromessa(l[tabela].get(id)));

export const gravar = (tabela, registro) =>
  transacao([tabela], 'readwrite', (l) => { l[tabela].put(registro); return registro; });

export const apagar = (tabela, id) => transacao([tabela], 'readwrite', (l) => { l[tabela].delete(id); });

// Para regras que mexem em várias tabelas juntas (apagar grupo solta as senhas, etc.).
export { transacao, comoPromessa };

export async function exportarTudo() {
  return transacao(TABELAS, 'readonly', async (l) =>
    Object.fromEntries(await Promise.all(TABELAS.map(async (t) => [t, await comoPromessa(l[t].getAll())]))));
}

// Restaurar backup = substituir tudo (um aparelho só; não há o que mesclar).
export const substituirTudo = (dados) => transacao(TABELAS, 'readwrite', (l) => {
  for (const t of TABELAS) {
    l[t].clear();
    for (const registro of dados[t] ?? []) l[t].put(registro);
  }
});

// Pede ao iOS para não limpar estes dados quando faltar espaço.
export async function protegerArmazenamento() {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || navigator.storage.persist();
}
