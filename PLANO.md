# Plano — Ateliê das Unhas

Agenda pessoal em PWA para iPhone. Stack, regras de negócio e fluxo do orquestrador estão no `CLAUDE.md`.

## Etapa 0 — Pré-requisitos

- [x] Node 22 como padrão (nvm `default` → 22, `.nvmrc` no projeto).
- [x] Commit inicial no git (os worktrees dependem dele).

## Etapa 1 — Ajustar o orquestrador (só documentação)

- [x] Adicionar a seção **Persona** no `CLAUDE.md`:
  - Mulher do ambiente corporativo, usa o app no iPhone entre reuniões, muitas vezes com uma mão só.
  - Precisa registrar algo em poucos segundos e ver o "hoje" de relance.
  - Visual sóbrio e elegante, sem clichês "femininos" (rosa, floral): ferramenta profissional de qualidade.
- [x] Adicionar a seção **Design** no `CLAUDE.md`, usando a skill taste (`.agents/skills/design-taste-frontend/`) só pelos arquivos abaixo, lidos pelo caminho:

  | Usar | Não usar |
  |---|---|
  | `library/palettes.json` — paletas prontas | Hero, "uma seção por tela", estrutura de seções |
  | `library/type.json` — pares de fontes | Fotografias, momentos, efeitos, cenas |
  | `references/system.md` — tokens, botões, formulários, acessibilidade | `gate.mjs`, `consistency.mjs`, `copy-lint` |
  | `references/motion.md` — hover/toque, reduced motion | `deal.mjs` (sorteio de layout) |
  | Um sistema visual só, sem violeta, contraste, alvos de 44px | |

  Motivo: a skill é feita para landing pages de empresas; seguida inteira, transformaria a agenda em site de vitrine.
- [x] **Não** registrar a skill em `.claude/skills/` (isso carregaria o fluxo de landing page e o `gate.mjs` a cada resposta).
- [x] O executor não muda: o orquestrador passa cores e fontes dentro de cada spec.
- [x] Skills do projeto instaladas em `.claude/skills/`:
  - `web-design-guidelines` (Vercel): o orquestrador usa para revisar a UI entregue pelos executores. Baixa as regras da internet a cada revisão.
  - `webapp-testing` (Anthropic): testes no navegador com Playwright.
- [x] Playwright + Chromium instalados em `.venv/` (o sistema não tem `pip`).
- [x] Registrar no fluxo do `CLAUDE.md`: revisar a UI com `web-design-guidelines` e testar com `webapp-testing` antes de cada merge de tela.

## Etapa 2 — Protótipo visual

- [x] O orquestrador escolhe 2–3 combinações de paleta + fonte da skill que combinem com a persona.
- [x] Monta uma tela estática "Hoje" em HTML com as variações lado a lado.
  - `prototipo/index.html` — publicado em https://claude.ai/artifact/S5DreaGQhn3hLqooSojhZv
- [x] A usuária final escolhe a variação: **C · Pedra**.
- [x] A escolha vira os tokens de design no `CLAUDE.md` (com tema escuro).

## Etapa 3 — Implementação

Cada fase é planejada e mostrada antes de começar, e entrega algo usável.

1. [x] **Base:** CRUD de atividades (React → API → SQLite) e login por senha.
1.5. [x] **Mês e Ajustes:** visão mensal (navegar entre meses, criar no dia escolhido), abas Hoje · Mês · Ajustes, botão + flutuante, três paletas (Pedra, Ardósia, Linho) com claro/escuro/automático guardados no aparelho, e "Sair".
2. [~] **PWA:** manifest, ícone, instalação no iPhone, teste via túnel HTTPS.
3. [ ] **Lembretes:** inscrição de push e job que dispara as notificações.
4. [ ] **Offline:** dados no IndexedDB, fila de alterações e sincronização.
5. [ ] **Deploy:** Oracle Cloud Free + Tailscale Funnel + `systemd`, backup diário do `.db`.

### Fase 1 — Base (concluída)

**Entrega:** abrir no navegador, entrar com a senha, ver "Hoje", criar, editar, concluir e excluir atividades.

**Decisões**
- Um `package.json` na raiz. `npm run dev` sobe um processo só: Express com o Vite embutido (modo middleware) — sem proxy, sem CORS, sem dois terminais. Em produção o Express serve `web/dist`.
- API pensada para a sincronização da fase 4: o cliente gera o UUID e grava com `PUT` (cria ou atualiza).
  - `POST /api/login` · `GET /api/atividades` · `PUT /api/atividades/:id` · `DELETE /api/atividades/:id` (exclusão lógica)
- Login: o cookie guarda um HMAC da senha — trocar `APP_PASSWORD` derruba a sessão; sem tabela de sessões. Tentativa errada espera 1s (freia força bruta).
- Validação no servidor: título obrigatório (até 200 caracteres), datas ISO, `fim` ≥ `inicio`.
- `inicio` é opcional: atividade sem data vira tarefa e aparece no grupo "Sem data".
- Sem biblioteca de rotas: 3 telas trocadas por estado (Login, Hoje, Formulário). Formulário em tela cheia, com "Cancelar" sempre visível.
- `web/src/api.js` concentra o acesso à API, para a fase 4 trocar por IndexedDB sem mexer nas telas.

**Telas**
- **Hoje** (como o protótipo C): "A seguir", "Mais tarde", "Concluídas", e abaixo "Próximos dias" e "Sem data". Estado vazio com orientação.
- **Formulário:** título, início, fim (`datetime-local`), descrição; excluir na edição.
- **Login:** um campo de senha e um botão.

**Distribuição**
1. [x] Orquestrador: esqueleto em camadas (SOLID, nomes em português — ver `CLAUDE.md`, Arquitetura): composição (`criarApp`), banco, autenticação, erros; no front `App`, `useAtividades`, `useAgora`, `servicos/api.js`, tokens.
2. Em paralelo, worktrees separados, arquivos sem sobreposição:
   - [x] executor (sonnet): validador, repositório, serviço e controlador de atividades + testes `node:test`.
   - [x] executor (haiku): `TelaLogin`.
   - [x] executor (sonnet): `TelaHoje`, `TelaFormularioAtividade`, componentes e `dominio/` (agrupamento e datas) + testes. Sonnet em vez de haiku: as regras de agrupamento pedem julgamento.
3. [x] Orquestrador: revisão (`web-design-guidelines`), teste no navegador em 390×844 (`webapp-testing`), merge.

### Fase 2 — PWA

**Entrega:** abrir pelo túnel HTTPS no Safari do iPhone, "Adicionar à Tela de Início" e usar em tela cheia, com ícone próprio.

**Decisões**
- `vite-plugin-pwa` em `injectManifest`, SW próprio em `web/sw.js`. Nesta fase o SW só guarda o app (HTML, JS, CSS, fontes, ícones); a API nunca passa pelo cache. Abrir sem internet mostra o app, mas sem dados — isso é a fase 4.
- Atualização silenciosa: a versão nova assume na próxima vez que o app abrir. Nada de recarregar no meio de um formulário.
- Ícone: fundo grafite da paleta Pedra com o círculo de "concluído" — o mesmo gesto do app. Fonte em `web/public/icone.svg`; PNGs 180 (iPhone), 192 e 512 (manifest, também `maskable`).
- iOS: `apple-touch-icon`, título "Agenda", barra de status `default` (legível nos modos claro e escuro).
- Ajustes ganha "Instalar no iPhone" com o passo a passo, só quando o app ainda está no navegador.
- O túnel rápido (`cloudflared`) muda de endereço a cada vez, e o ícone instalado fica preso ao endereço. Serve para testar; a instalação definitiva vem com o domínio fixo da fase 5.

**Distribuição:** tarefa pequena e de configuração — o orquestrador faz.

**Testar no iPhone**
1. `npm run build && APP_PASSWORD=... npm start` (o service worker só existe no build; no `npm run dev` ele fica desligado).
2. Em outro terminal, o túnel (o `cloudflared` é um binário só, sem conta):
   ```
   curl -L -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
   chmod +x ~/.local/bin/cloudflared
   cloudflared tunnel --url http://localhost:3000
   ```
3. Abrir no Safari o endereço `https://….trycloudflare.com` que aparece, entrar e adicionar à Tela de Início.

- [x] Manifest, ícones, service worker, dica de instalação em Ajustes — verificados no Chromium (manifest, ícones, SW ativo, app abre sem internet).
- [ ] Conferir no iPhone de verdade: ícone, tela cheia, barra de status nos modos claro e escuro.

### Senhas (pedido extra, fora das fases)

**Entrega:** aba Senhas como o app do iPhone: busca, grade de seções com ícones coloridos (Todas, Códigos, Wi-Fi, Segurança, Apagadas), lista, detalhe com mostrar/copiar senha e código 2FA ao vivo, formulário com "senha forte" sugerida.

**Decisões**
- Proteção só pelo login do app, por escolha da usuária: o servidor lê as senhas. Criptografia com senha-mestra fica como evolução.
- Chaves-senha (passkeys) ficam de fora: um app web não consegue guardar nem usar.
- Ícones próprios no estilo do iPhone (círculo colorido + símbolo branco), não os da Apple. Cores das seções viram tokens.
- API igual à de atividades (`PUT` com UUID do cliente, último a gravar vence). Apagar manda para Apagadas; `?definitivo=1` apaga de vez; após 30 dias o servidor remove.

**Distribuição**
1. Em paralelo (worktrees):
   - [x] executor (sonnet): backend de senhas + testes.
   - [x] executor (sonnet): `dominio/` — TOTP, senha forte, segurança, categorias + testes.
   - [x] orquestrador: `api.js`, `useSenhas`, aba nova, tokens das seções.
2. [x] executor (sonnet): telas e componentes (depende do domínio).
3. [x] Pedidos durante a entrega:
   - ordem alfabética (regra + teste);
   - ícone do próprio site, buscado pelo nosso servidor com proteção contra acesso à rede interna (executor sonnet);
   - grupos com chave primária e `grupo_id` como chave estrangeira (executores sonnet: backend e telas, em paralelo).
4. [x] orquestrador: revisão, teste no navegador 390×844 (claro e escuro), merge.

## Depois da fase 5

- Separar "Trabalho" de "Pessoal".
- Recorrência.

### Finanças (pedido extra) 

**Entrega:** aba Finanças no padrão das Senhas: gastos com valor, data, forma de pagamento (débito, crédito, Pix), categoria/subcategoria e notas; resumo mensal e anual; relatório visual agrupado por data e tipo. Botões e campos mais arredondados.

**Decisões (tomadas com a usuária)**
- Só gastos (sem entradas/saldo). "Notas avulsas" = campo de notas dentro do gasto.
- Categorias em **dois níveis** criadas pela usuária (Casa › Luz), como os grupos das Senhas.
- Botões e campos com cantos de **20px** no app todo (`--raio-controle: 14px → 20px`; chips continuam 99px).
- Gráficos em **CSS puro, sem biblioteca** (0 kB a mais): barras horizontais e colunas cobrem todos os agrupamentos. Biblioteca (ex.: uPlot, ~20 kB) só se surgir pedido de linha/tendência interativa.
- Online, como Senhas (sem fila offline). O servidor manda todos os gastos e o front agrupa.
- Valor em **centavos inteiros** (nunca ponto flutuante). Data do gasto como dia do calendário `AAAA-MM-DD`, sem fuso (exceção à regra de UTC: um gasto é de um dia, não de um instante).
- Fora por enquanto: lixeira de gastos (exclusão lógica com confirmação de segundo toque), categorias sugeridas prontas, orçamento/metas, parcelamento, exportar CSV.

**Regra de negócio (levar ao `CLAUDE.md` como regra 11 ao implementar; regra 7 passa a ter Hoje · Mês · Finanças · Senhas · Ajustes; Design: raio 20px)**
- Gasto: `id` (UUID do cliente), `valor_centavos` (inteiro > 0), `descricao` (opcional; sem ela a lista mostra o nome da categoria), `data`, `forma_pagamento` (`debito` | `credito` | `pix`), `categoria_id`, `notas`, `updated_at`, `deleted_at`.
- Categoria: `id`, `nome`, `pai_id` (nulo = categoria; preenchido = subcategoria), `updated_at`. Nome único entre irmãs, sem diferenciar maiúsculas nem acentos. Subcategoria não tem filhas. O gasto aponta para categoria ou subcategoria (chave estrangeira). Apagar categoria apaga as subcategorias; os gastos ficam "Sem categoria".
- Valores sempre em `R$` (`Intl.NumberFormat('pt-BR')`), algarismos tabulares.

**Banco**
```
categorias_gastos (id PK, nome, pai_id → categorias_gastos(id) ON DELETE CASCADE, updated_at)
gastos (id PK, descricao, valor_centavos INTEGER, data TEXT, forma_pagamento,
        categoria_id → categorias_gastos(id) ON DELETE SET NULL, notas, updated_at, deleted_at)
```

**API** (mesmo padrão de senhas/grupos: `PUT` com UUID do cliente, último `updated_at` vence)
- `GET/PUT/DELETE /api/categorias-gastos[/:id]` — DELETE apaga de vez (cascata nas subcategorias).
- `GET /api/gastos` (só não excluídos, data desc) · `PUT /api/gastos/:id` · `DELETE /api/gastos/:id` (lógico).
- Validação: valor inteiro 1…10¹⁰ centavos; data real no calendário; forma na lista; categoria existente; pai de subcategoria existe, é raiz e a categoria não tem filhas.

**Domínio** (`web/src/dominio/financas.js`, funções puras + testes)
- `paraCentavos("1.234,56")`, `formatarValor`, `textoDeCentavos`, `hojeLocal`, `chaveMes`, `deslocarMes`, `nomeMes`, `rotuloDia` (Hoje/Ontem/"Seg., 16 de nov.").
- `noPeriodo(gastos, '2026-11' | '2026')`, `total`, `raizes`, `subcategoriasDe`, `nomeCategoria` ("Casa › Luz"), `daCategoria`, `porDia`.
- `agrupar(gastos, por, categorias, periodo)` → `[{ chave, nome, total, quantidade }]`, `por` = `categoria` (subcategoria soma na mãe) · `subcategoria` · `forma` · `tempo` (dias do mês ou 12 meses do ano, incluindo zerados).

**Telas** (`web/src/telas/financas/`, navegação interna como `FluxoSenhas`)
- **Início:** título "Finanças", seletor de mês (‹ Novembro de 2026 ›), total do mês em destaque, botão Relatório, grade de cartões (Todos + uma por categoria, com o total do mês no lugar da contagem; "Sem categoria" só se houver gasto), botão "Nova categoria" e + flutuante para novo gasto.
- **Lista** (Todos ou uma categoria): total; numa categoria com subcategorias, subtotais por subcategoria no topo (o "group by"); gastos agrupados por dia, do mais recente, com total do dia. Linha: descrição (ou categoria), meta "Subcategoria · Pix", valor à direita. Toque abre a edição. "Editar" na barra: renomear, nova subcategoria, apagar categoria.
- **Formulário do gasto:** valor primeiro (`inputmode="decimal"`, foco automático, grande), descrição, data (`type="date"`, hoje por padrão), forma de pagamento (3 botões segmentados), categoria (`select` com `optgroup` por categoria e as subcategorias), notas; Excluir com segundo toque ao editar. Na lista de uma categoria, o + já vem com ela.
- **Formulário da categoria:** nome e "Dentro de" (nenhuma = categoria principal), este só quando ela não tem subcategorias.
- **Relatório:** Período Mês | Ano com ‹ ›; Agrupar por Categoria · Subcategoria · Pagamento · Tempo; filtro de categoria; total do período; gráfico: barras horizontais (nome, valor, %) para grupos; colunas (dias ou meses) para tempo, com o valor ao tocar. Gráfico com texto alternativo (lista/rotulagem acessível).
- Componentes: `componentes/financas/GraficoBarras.jsx`, `GraficoColunas.jsx` (divs + CSS, cor `--accent`).

**Distribuição**
1. Em paralelo (worktrees):
   - [x] executor (sonnet): backend de categorias e gastos + testes (`node --test server/`).
   - [x] executor (sonnet): `dominio/financas.js` + testes (`node --test web/src/dominio/`).
   - [x] orquestrador: raio 20px, regras no `CLAUDE.md`, `api.js`, `useFinancas`, aba nova em `BarraAbas` e `App`.
2. [ ] executor (sonnet): telas e componentes de Finanças (depende do domínio).
3. [ ] orquestrador: revisão (`web-design-guidelines`), teste no navegador 390×844 (`webapp-testing`), merge.

> **2026-11-16:** o app virou 100% local (sem servidor, login nem lembretes). As rotas `/api/*` citadas acima não existem mais — ver `docs/plano-app-local.md`.
