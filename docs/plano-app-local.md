# Arquitetura: app 100% local

O **Ateliê das Unhas** é a agenda de uma manicure (uma profissional, um usuário). Roda como PWA instalado na tela de início do iPhone.
Os dados ficam só no aparelho, no IndexedDB. Não há servidor de aplicação: um host estático com HTTPS (GitHub Pages) só entrega os arquivos para instalar e atualizar.

Para as funcionalidades, ver [funcionalidades.md](funcionalidades.md). Para instalar, ver [publicar-no-iphone.md](publicar-no-iphone.md).

## Decisões

1. **Sem login e sem notificações.** A proteção é o bloqueio do iPhone. Não há lembretes automáticos; o lembrete à cliente sai pelo WhatsApp, com um toque.
2. **IndexedDB nativo** em vez de Dexie, para baixar e carregar menos JS.
3. **Carimbos em UTC** (`updated_at`, ISO 8601). Dia do atendimento e dia do gasto são `AAAA-MM-DD` no calendário local; horário é minutos desde 00:00.
4. **Backup comprimido e criptografado.** O arquivo `.json` passa por gzip (`CompressionStream`) e AES-GCM, com chave PBKDF2 (600 000 iterações, SHA-256) da frase-senha. Sal e IV vão no próprio arquivo. Código em `web/src/dominio/backup.js`.
5. **Restaurar substitui tudo.** Um aparelho só, sem mesclar, com confirmação de segundo toque.
6. **Service worker só guarda o app.** Nenhum dado de cliente ou gasto passa por ele.
7. **Sem biblioteca de componentes.** CSS puro com variáveis (`web/src/estilos/tokens.css`).

## Dados no aparelho

`web/src/servicos/bancoLocal.js` tem uma tabela por tipo de registro, com chave `id`:

| Tabela | Conteúdo |
|---|---|
| `clientes` | Clientes |
| `servicos` | Serviços (nome, duração, preço) |
| `pacotes` | Modelos de pacote |
| `pacotes_clientes` | Vendas de pacote (cópia do pacote no dia da venda) |
| `agendamentos` | Atendimentos, com os itens copiados no momento |
| `bloqueios` | Trechos de um dia fechados |
| `folgas` | Dias inteiros fechados (id = o dia) |
| `configuracoes` | Horário de atendimento (id `expediente`) |
| `gastos` | Gastos do salão |
| `categorias_gastos` | Categorias e subcategorias de gastos |

Exclusão de cliente, serviço, pacote e gasto é lógica (`deleted_at`). Atendimento não se apaga: cancelado fica no histórico.
A regra de integridade fica em `web/src/servicos/api.js`, o único ponto que lê e grava dados. As telas e os hooks só chamam esse arquivo.

Saldo de pacote e receita não são gravados: são calculados a partir dos atendimentos e das vendas.

## Backup

- Em **Ajustes → Backup**, exportar gera o arquivo `.json` criptografado e abre a folha de compartilhamento do iOS (Arquivos ou iCloud Drive).
- A frase-senha (mínimo de 8 caracteres) é digitada duas vezes e não tem recuperação.
- Restaurar lê o arquivo, pede a frase-senha e substitui todas as tabelas.
- A data do último backup fica em `localStorage`. Ajustes alerta após 30 dias sem backup.
- `navigator.storage.persist()` é pedido ao iOS para o armazenamento não ser apagado sem aviso.

## Publicação

- Build estático com Vite (`npm run build`, saída em `web/dist`). `base: './'`, então funciona em qualquer subpasta.
- O workflow `.github/workflows/publicar.yml` roda `npm test`, faz o build e publica no GitHub Pages a cada push na `main`.
- O PWA usa `vite-plugin-pwa` em modo `injectManifest`, com o service worker próprio em `web/sw.js`.
- Nova versão: o service worker baixa e espera; o topo mostra "Nova versão disponível." com Atualizar (`web/src/hooks/useAtualizacao.js`).

## Limites aceitos

- Sem sincronização entre aparelhos.
- Apagar o app ou trocar de iPhone sem backup perde os dados.
- Sem notificações nativas.
- Trocar o endereço publicado cria outro banco de dados no aparelho. Faça backup antes.
- `listar()` lê a tabela inteira. Com dezenas de milhares de registros, vale usar índice e cursor.

## Fora do escopo por enquanto

Mais de uma profissional, agendamento pela própria cliente (página pública), lembrete automático.

## Testar

```
npm test
npm run build && npm run preview
npm run massa
```

Os testes são `node:test`, só para a lógica em `web/src/dominio/*.test.js`.
