# Plano: app 100% local (sem servidor)

Status: **concluído (2026-11-16).** O app é 100% local; o servidor foi removido. Fases 1–4 e 6 feitas; a 5 (Atalho) foi descartada pela decisão 1. O código antigo do servidor está no histórico do git (antes deste commit).

## Objetivo

O app passa a rodar só no iPhone, como PWA instalado na tela de início. Os dados ficam no IndexedDB do aparelho.
Não há servidor de aplicação: um host estático com HTTPS (GitHub Pages ou Cloudflare Pages) só entrega os arquivos para instalar e atualizar.

## Ponto de partida

- `web/src/servicos/api.js` é o único ponto que fala com o servidor. Os hooks (`useAtividades`, `useSenhas`) só chamam funções dele.
  Por isso, a migração consiste em **trocar a implementação desse ponto**, mantendo as mesmas assinaturas. Telas e hooks quase não mudam.
- O Dexie ainda não foi implementado: hoje a UI lê direto da API.
- O `IconeCredencial` busca os ícones em `/api/icones/:dominio`, que depende do servidor.

## Decisões (tomadas)

1. **Lembretes:** o campo `lembrar_em` sai do formulário e da interface. A fase 5 (Atalho do iOS) não será feita.
2. **Trava do app:** só o bloqueio do iPhone, sem tela de login nem PIN.
3. **Dados atuais:** o app local começa vazio, sem migrar do SQLite.
4. **Memória mínima:** IndexedDB nativo em vez do Dexie (menos JS baixado e carregado); cada aba só lê suas tabelas quando é aberta (como hoje); o backup é comprimido com gzip (`CompressionStream`) antes de cifrar; o service worker guarda só o app.
5. **Restaurar backup substitui tudo** (um aparelho só, sem mescla), com confirmação.

## Fases

### 1. Banco local
- ✅ `web/src/servicos/bancoLocal.js`: tabelas `atividades`, `senhas`, `grupos_senhas`, `gastos`, `categorias_gastos`.
- Regras de banco que hoje o SQLite garante passam para o front: nome de grupo único, `ON DELETE SET NULL` (grupo → senhas, categoria → gastos), `ON DELETE CASCADE` (categoria → subcategorias), dentro de `transacao()`.
- Reescrever `api.js` (renomear para `repositorio.js` se o nome confundir) mantendo as funções `listarAtividades`, `salvarAtividade`, `excluirAtividade`, `listarSenhas`, `salvarSenha` e `apagarSenha`, agora lendo e gravando no Dexie.
- Mover para o front as regras que hoje vivem no servidor:
  - validação de `ValidadorAtividade` e `ValidadorSenha`, em `dominio/`, com os testes migrados;
  - exclusão lógica (`deleted_at`);
  - limpeza de Apagadas com mais de 30 dias, feita ao abrir o app.
- Remover login e sair: `TelaLogin`, a situação `precisaLogin` e o botão Sair em Ajustes.
- Aceite: criar, editar e excluir funcionam com o modo avião ligado; `node --test` passa.

### 2. Armazenamento persistente
- Ao iniciar, chamar `navigator.storage.persist()`. Se `navigator.storage.persisted()` retornar `false`, mostrar um aviso discreto em Ajustes.
- Aceite: Ajustes mostra "Armazenamento: protegido" ou o aviso.

### 3. Exportar / Importar (backup)
- Em Ajustes, **Exportar** gera um arquivo `.json` com atividades e senhas, salvo pela folha de compartilhamento do iOS (`navigator.share` com `File`, com download como alternativa). O destino é o Arquivos ou o iCloud Drive.
- **O arquivo contém senhas, então é obrigatório criptografar:** a usuária digita uma frase-senha na hora de exportar. Usar WebCrypto: PBKDF2 (≥ 600 000 iterações, SHA-256) para derivar a chave e AES-GCM para cifrar. Sal e IV aleatórios vão no próprio arquivo.
- **Importar** abre o arquivo, pede a frase-senha e, após confirmação, substitui tudo (`substituirTudo`).
- ✅ Criptografia pronta em `dominio/backup.js` (gzip + AES-GCM, PBKDF2 600 000).
- Mostrar a data do último backup e um lembrete na tela Ajustes se passar de 30 dias.


### 4. Ícones dos sites
- Trocar `/api/icones/:dominio` por `https://<dominio>/apple-touch-icon.png`, com `/favicon.ico` como alternativa. O ícone continua vindo do próprio site, nunca de um serviço de terceiros.
- Cache no service worker (runtime, por domínio) para os ícones aparecerem offline.
- Sem ícone: inicial do nome, como hoje.

### 5. Lembretes via Atalho do iOS (opcional, se a decisão 1 for "c")
- Publicar um Atalho "Organizador: lembrete" que recebe um texto (`titulo|data ISO`) e cria um item no app Lembretes.
- Ao salvar uma atividade com `lembrar_em`, o app abre `shortcuts://run-shortcut?name=...&input=text&text=...`.
- Limitação conhecida: editar ou excluir a atividade não altera o lembrete criado. Avisar isso no formulário.
- Validar no iPhone antes de investir: medir se a troca de app incomoda.

### 6. Remover o servidor e publicar
- Apagar `server/` e as dependências `express` e `web-push`. Ajustar os scripts do `package.json` para `vite` e `vite build`.
- Revisar o `web/sw.js`: tirar push e exceções da API; manter o precache do app.
- Deploy estático (GitHub Pages ou Cloudflare Pages) com HTTPS.
- Instalação: abrir a URL no Safari e usar Compartilhar → Adicionar à Tela de Início. **Fazer um backup antes de qualquer troca de domínio**: cada domínio tem um IndexedDB separado, então os dados não migram sozinhos.

## Limites aceitos

- Sem sincronização entre aparelhos.
- Apagar o app ou trocar de iPhone sem backup perde os dados. O Exportar existe para isso.
- Sem notificações nativas (exceto pelo Atalho da fase 5).

## Ordem e delegação

As fases 1 → 2 → 3 rodam em sequência e tocam regras centrais, então ficam com o orquestrador.
As fases 4 e 5 são independentes e podem ir para o `executor` em worktree.
A fase 6 vem por último, depois de validar o app no iPhone.
