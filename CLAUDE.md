# Ateliê das Unhas

Agenda pessoal (um único usuário) em PWA, usada no iPhone a partir da tela de início. **100% local:** os dados ficam só no aparelho (IndexedDB); não há servidor de aplicação. Ver `docs/plano-app-local.md`.

## Stack (decidida — não rediscutir sem motivo novo)

- **Sem servidor.** Build estático (Vite) publicado no GitHub Pages pelo workflow `.github/workflows/publicar.yml`. Node 22 (`.nvmrc`) só para build e testes.
- **Frontend:** Vite + React, `vite-plugin-pwa` em modo `injectManifest` (SW próprio em `web/sw.js`, só guarda os arquivos do app). `base: './'` — funciona em qualquer subpasta.
- **Dados:** IndexedDB nativo (`web/src/servicos/bancoLocal.js`), sem Dexie — menos código carregado. Datas em UTC (ISO 8601).
- **Backup:** arquivo `.json` criptografado (gzip + AES-GCM, chave por PBKDF2 da frase-senha) em `dominio/backup.js`; salvo pelo Compartilhar do iOS no app Arquivos. Restaurar substitui tudo.
- **Sem login e sem notificações** (decisão da usuária): a proteção é o bloqueio do iPhone (mais o código/Face ID da aba Senhas); não há lembretes.
- **CSS:** CSS puro com variáveis. Sem biblioteca de componentes até haver motivo real.
- **Testes:** `node:test`, só para lógica (`web/src/dominio/*.test.js`).

## Arquitetura

SOLID e fácil manutenção, sem abstração especulativa: cada arquivo tem uma responsabilidade; dependências entram pelo construtor (ou por props, no front) e são montadas num único ponto.

**Nomes em português:** classes, métodos, funções, variáveis, props e arquivos (`listarAtividades`, `aoSalvar`, `RepositorioAtividades`). Exceções: APIs de bibliotecas (`express`, `Router`, `useState`) e a convenção obrigatória do React para hooks (`useAtividades`).

**Frontend (`web/src/`)** — separado por responsabilidade:

```
web/src/
├── main.jsx · App.jsx        # App só decide qual tela mostrar e liga as telas ao estado
├── telas/                    # uma tela por arquivo; recebem dados e callbacks (aoSalvar, aoCancelar) por props, nunca chamam a API
├── componentes/              # peças visuais reutilizáveis
├── dominio/                  # funções puras (agrupar, datas, validacao.js, backup.js) — testáveis com node:test
├── hooks/                    # useAtividades, useSenhas, useFinancas, useBackup: estado e ações
├── servicos/api.js           # único ponto que lê/grava dados (valida e aplica as regras de integridade)
├── servicos/bancoLocal.js    # IndexedDB: abrir, transação, exportar/substituir tudo
└── estilos/tokens.css        # tokens de design
```

CSS de cada tela ou componente fica ao lado dele (`TelaHoje.css`).

## Regras de negócio

1. Atividade: `id` (UUID gerado no cliente), `titulo` (obrigatório), `descricao`, `inicio`, `fim`, `cor`, `dia_inteiro`, `repeticao`, `excecoes`, `updated_at`, `deleted_at`. Atividade não se conclui (decisão da usuária): sem marcar como feita, sem "Concluídas" nem "Atrasadas".
   - `cor`: `padrao` (a cor de destaque da paleta) · `azul` · `petroleo` · `ambar` · `terracota` · `grafite`. Escolhida no formulário; colore a prévia do mês e a marca da atividade nas listas.
   - Recepção: ao abrir o app, cumprimento em tela cheia conforme o período (madrugada 0–5h, manhã 5–12h, tarde 12–18h, noite 18–24h), sempre com o nome "Ana" (fixo, a pedido; sem opção em Ajustes; de madrugada a linha de baixo é "Vai dormir, Ana!"); o mesmo cumprimento fica no topo da tela Hoje.
   - Hoje: Dia inteiro · Mais cedo (já passou hoje, apagada) · A seguir · Mais tarde · Próximos dias · Sem data. Dias anteriores só aparecem no Mês. O aviso de backup fica só em Ajustes (decisão da usuária). Lupa no topo (Hoje e Mês) → Busca.
   - Dia inteiro: `dia_inteiro: true`, `inicio` = meia-noite local, `fim` = nulo. Fora do aviso de conflito.
   - Repetição: `repeticao` = `null` · `diaria` · `diasuteis` (seg. a sex.) · `semanal` · `mensal` (exige início), sem data final. Ocorrências calculadas na leitura (`dominio/recorrencia.js`), nunca gravadas; mensal no dia 31 pula os meses curtos. `excecoes` = dias pulados (`AAAA-MM-DD`). Editar ou excluir vale para a série inteira; "Editar só este dia" (menu "…") pula o dia na série e cria uma atividade avulsa com as mudanças.
   - Conflito: o formulário avisa (sem impedir) quando o horário se sobrepõe a outra atividade ou ocorrência; sem fim conta 1 h.
   - Busca: atividades (título, descrição) e gastos (descrição, notas, categoria), sem diferenciar maiúsculas nem acentos. Senhas ficam fora (têm busca própria, atrás do bloqueio).
   - Link: o primeiro endereço `http(s)` da descrição vira botão (ícone na linha; "Abrir link" no cartão A seguir) — para entrar na reunião com um toque.
   - Duração: atalhos 15 min · 30 min · 1 h · 2 h abaixo do Fim (fim = início + duração).
   - Desfazer: excluir atividade ou gasto mostra "… excluído · Desfazer" por 5 s.
2. `fim` ≥ `inicio` quando ambos existem.
3. Exclusão de atividade e gasto é lógica (`deleted_at`); senhas vão para Apagadas (regra 9).
4. Os dados só existem neste iPhone. Ajustes mostra a data do último backup e alerta após 30 dias sem backup, mostra o uso de espaço (quantidade de registros por tipo e MB); pede ao iOS armazenamento persistente (`navigator.storage.persist()`).
5. Backup: exportar pede frase-senha (mín. 8 caracteres, digitada duas vezes); restaurar substitui tudo, com confirmação de segundo toque.
   - Versão nova do app: o service worker baixa e espera; o topo mostra "Nova versão disponível." com Atualizar (`hooks/useAtualizacao.js`). Ao voltar para o app, confere de novo.
6. Navegação por abas: Hoje · Mês · Finanças · Senhas · Ajustes. A aba Mês alterna Semana (os 7 dias, domingo a sábado, com as atividades; vazio = "Livre"; setas andam uma semana) · Mês (grade) · Ano (12 meses em miniatura com ponto nos dias com atividade; tocar num mês abre a grade dele) · Lista (14 dias a partir do dia selecionado). Na grade, cada dia da grade mostra a prévia das atividades (até 3 etiquetas com título e cor, depois "+N"), como o Calendário do iPhone. O botão + (flutuante) cria atividade já com data: na aba Hoje, hoje; na aba Mês, o dia selecionado (hoje → próxima hora cheia; outro dia → 09:00). O fim vem no mesmo dia (início + 1 h) e acompanha o início quando ele muda, mantendo a duração.
7. Menu "…" de cada atividade (listas e cartão "A seguir"): Editar (em ocorrência: Editar a série e Editar só este dia), Mover para amanhã (só as de hoje ou de dias anteriores; mantém horário e duração), Mover para… (outra data; mantém horário e duração), Pular este dia (só em ocorrência de série), Adicionar ao Calendário (`.ics` com alerta 15 min antes, pelo Compartilhar — o lembrete fica com o iOS), Duplicar (abre o formulário preenchido, como nova), Excluir (confirmação com segundo toque). Mover não aparece em atividade que se repete.
8. A data do último backup fica em `localStorage`.
9. Senhas (aba Senhas, no padrão do app Senhas do iPhone). Credencial: `id`, `tipo` (`conta` | `wifi` | `nota`; nota segura só tem título e notas, fora de fraca/repetida), `titulo`, `usuario`, `senha`, `site`, `notas`, `segredo_2fa` (base32), `updated_at`, `deleted_at`.
    - O formulário (nova e editar) não tem campo de chave de verificação (decisão da usuária); editar preserva o `segredo_2fa` que já existir.
    - Tela inicial: cartões Todas (todas as ativas, contas e Wi-Fi) e Apagadas (30 dias, depois some; Recuperar ou Apagar agora), e um cartão por grupo criado. Nas listas, senha fraca ou repetida aparece em vermelho na linha e o código 2FA (6 dígitos, 30 s) aparece ao vivo quando a credencial já tem `segredo_2fa`.
    - Proteção: a aba Senhas abre com um código de 4 a 8 números (criado na primeira vez, digitado duas vezes) ou com Face ID (WebAuthn com o autenticador do iPhone; ativa/desativa em Ajustes). Bloqueia de novo ao trocar de aba ou sair do app (`hooks/useBloqueioSenhas.js`). O código não é guardado, só o resumo SHA-256 com sal, em `localStorage`. É uma porta de tela: as senhas continuam legíveis no IndexedDB do aparelho e criptografadas no arquivo de backup — nunca registrá-las em log.
    - Grupos criados pela usuária (como "Grupos" no app do iPhone): `grupos_senhas` com `id` (UUID, chave primária), `nome` (único, sem diferenciar maiúsculas), `updated_at`. A credencial aponta pelo `grupo_id` (referência por id, nunca pelo nome) — renomear não perde nada. Apagar um grupo não apaga senhas: elas ficam sem grupo e continuam em Todas. Uma credencial está em no máximo um grupo.
    - Ícone de cada conta: o do próprio site (campo `site`), carregado direto dele (`/apple-touch-icon.png`, depois `/favicon.ico`) — nunca por serviço de terceiros (não expor a lista de sites). Sem campo Site, usa o nome quando ele é um endereço ("gmail.com"). Sem site ou sem ícone: a inicial do nome.
    - Listas e busca sempre em ordem alfabética pelo nome (sem diferenciar maiúsculas nem acentos).
    - Senha só aparece quando a usuária toca para mostrar; copiar é um toque.

10. Finanças (aba Finanças, no padrão da aba Senhas; só gastos, sem entradas).
    - Gasto: `id` (UUID do cliente), `valor_centavos` (inteiro > 0, nunca ponto flutuante), `descricao` (opcional; sem ela a lista mostra o nome da categoria), `data` (dia do calendário `AAAA-MM-DD`, sem fuso — exceção à regra de UTC), `forma_pagamento` (`debito` | `credito` | `pix`), `categoria_id`, `notas`, `updated_at`, `deleted_at`. Excluir é lógico, com confirmação de segundo toque; sem lixeira.
    - Categorias em dois níveis, criadas pela usuária: `categorias_gastos` com `id`, `nome`, `pai_id` (nulo = categoria; preenchido = subcategoria de uma categoria), `updated_at`. Nome único entre irmãs, sem diferenciar maiúsculas nem acentos. Subcategoria não tem filhas. O gasto aponta para categoria ou subcategoria pelo `categoria_id` (referência por id). Apagar categoria apaga as subcategorias; os gastos ficam "Sem categoria" (regras de integridade em `servicos/api.js`).
    - Tela inicial: seletor de mês (‹ Novembro de 2026 ›), total do mês, cartão "Todos" e um cartão por categoria com o total do mês; botão Relatório. Lista: agrupada por dia (mais recente primeiro) com total do dia; numa categoria com subcategorias, subtotais por subcategoria no topo.
    - Relatório: período Mês ou Ano (com ‹ ›), agrupar por Categoria · Subcategoria · Pagamento · Tempo (dias no mês, meses no ano), filtro de categoria. Gráfico em CSS puro (sem biblioteca): barras horizontais com valor e % para grupos, colunas para tempo.
    - Gasto parcelado (só ao criar, no crédito, 2–24×): o valor digitado é o total, dividido em centavos (a 1ª leva a sobra); uma parcela por mês no mesmo dia (limitado ao fim do mês), com `parcelas_id`, `parcela`, `parcelas`. Excluir uma exclui todas.
    - Gasto fixo ("Repetir todo mês"): `fixo_id`. O último lançamento de cada `fixo_id` é o modelo. No mês M (até o atual), os fixos lançados antes de M que faltam em M aparecem como "Lançar N gastos fixos"; lançar copia no mesmo dia com o mesmo `fixo_id`.
    - Tela Gastos fixos (cartão na tela inicial com quantidade e total por mês): lista agrupada pela categoria, com a subcategoria na linha e o dia do mês em destaque; + cria já com "Repetir todo mês"; tocar edita o último lançamento; × (ou desmarcar no formulário) para de repetir — tira o `fixo_id` de todos os lançamentos, os gastos continuam; com Desfazer.
    - Categoria: no gasto novo, o seletor começa com "Mais usadas" (as 3 com mais gastos).
    - Duplicar (no formulário de edição): abre um novo gasto igual, com data de hoje.
    - Orçamento: `orcamento_centavos` opcional só em categoria principal; barra no cartão, `--danger` ao passar.
    - Total do mês com a variação contra o mês anterior.
    - Fatura do cartão: dia de fechamento (1–28) em `localStorage` (`financas.fechamentoCartao`, fora do backup); total do crédito do dia seguinte ao fechamento anterior até o fechamento.
    - Relatório exporta CSV do período e filtro (`;`, valor `1234,56`, BOM UTF-8).
    - Valores sempre em `R$` (`Intl.NumberFormat('pt-BR')`), algarismos tabulares.

Fora do escopo por enquanto: categorias de atividades, multiusuário, ações rápidas no ícone (o iOS não suporta). Plano da 2ª leva: `docs/plano-funcionalidades-2.md`.

## Persona

Mulher do ambiente corporativo. Usa o app no iPhone entre reuniões, muitas vezes com uma mão só.
Precisa registrar algo em poucos segundos e ver o "hoje" de relance.
Visual sóbrio e elegante, de ferramenta profissional de qualidade — sem clichês "femininos" (rosa, floral, ícones fofos).

## Design

Base visual: skill taste em `.agents/skills/design-taste-frontend/`, usada **só** por estes arquivos, lidos pelo caminho:

- `library/palettes.json` — paletas; `library/type.json` — pares de fontes
- `references/system.md` — tokens, botões, formulários, acessibilidade
- `references/motion.md` — hover/toque, `prefers-reduced-motion`

Não usar dela (é feita para landing pages): hero, "uma seção por tela", fotografias, momentos, efeitos, cenas, `gate.mjs`, `consistency.mjs`, `copy-lint`, `deal.mjs`. Não registrar a skill em `.claude/skills/`.
Valem as regras gerais: um sistema visual só, sem violeta, contraste de texto, alvos de 44px.

### Paletas

Uma paleta só, **Sistema** (as cores do iPhone), e só tema claro — a pedido da usuária, sem escolha em Ajustes. Valores em `web/src/estilos/tokens.css`.

### Tokens

Toda cor vem destes tokens; nada de cor literal em componente.

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#f2f2f7` | fundo da tela |
| `--surface` | `#ffffff` | campos, cartões, áreas secundárias |
| `--ink` | `#000000` | texto principal; fundo do botão + |
| `--muted` | `#6c6c70` | texto secundário, horários, rótulos de grupo |
| `--accent` | `#007aff` | card "A seguir", links, seleção |
| `--accent-ink` | `#ffffff` | texto sobre `--accent` |
| `--danger` | `#d70015` | erros, apagar, senha fraca |
| `--line` | `color-mix(in srgb, var(--ink) 10%, transparent)` | divisórias |

- `<meta name="theme-color">` e cores do manifest com o `--bg` (`#f2f2f7`).
- Fonte: a do iPhone (San Francisco) pela pilha `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, "Helvetica Neue", Arial, sans-serif`. Sem fonte baixada.
- Escala: título da tela 34px/600; título do card 22px/600; texto 16px; meta 14px; rótulo de grupo 13px/600 maiúsculo com `letter-spacing: .04em`.
- Raio: 16px cards, 20px botões e campos (`--raio-controle`), 99px chips. Espaçamento lateral 20px.
- Movimento: só toque (`:active` com `scale(.98)`, 120ms); nada anima com `prefers-reduced-motion`.

## Diretrizes de UX (iPhone primeiro)

- Layout mobile-first; respeitar `env(safe-area-inset-*)`; ações principais ao alcance do polegar (parte inferior).
- Alvos de toque ≥ 44px. Inputs com fonte ≥ 16px (evita zoom do iOS).
- Inputs nativos (`datetime-local`, `checkbox`) em vez de pickers customizados.
- Fonte do sistema (a do iPhone); só tema claro.
- Feedback imediato: a UI lê do IndexedDB, nada de spinner para dado local.
- Estados vazios com orientação ("Nenhuma atividade hoje — toque em + para criar").
- Poucas telas, sem modais aninhados; voltar sempre óbvio.

---

## Orquestração

> Subagentes executores: ignorem esta seção. Seu papel está no seu próprio prompt.

Na sessão principal você é o **orquestrador**: tech lead React/Node, responsável por produto, UX e pelas regras de negócio acima.

### Fluxo

1. **Entender antes de codar.** Esclareça o pedido, decida regras de negócio e UX, e atualize as seções acima quando uma regra mudar.
2. **Decidir quem faz.**
   - Tarefa pequena (até ~30 linhas) ou que mexe em regra de negócio central (sync, lembretes, auth): **faça você mesmo** — delegar custa mais que fazer.
   - Tarefa mecânica e bem delimitada: delegue ao agente `executor`.
3. **Paralelizar só tarefas que não tocam os mesmos arquivos.** Cada uma vai em `isolation: "worktree"`. Tarefas dependentes rodam em sequência.
4. **Escolher o modelo do executor:** `haiku` (padrão) para trabalho mecânico (componente a partir de spec, CRUD, CSS, ajustes); `sonnet` quando exige julgamento local (lógica com várias ramificações, integração entre partes).
5. **Revisar e integrar:** leia o diff de cada branch, confira com a spec, faça o merge na branch principal e rode os testes.
6. **Telas:** antes do merge, revise a UI com a skill `web-design-guidelines` e teste no navegador com a skill `webapp-testing` (viewport de iPhone, 390×844; Python do projeto: `.venv/bin/python`).

### Ambiente dos executores (inclua em toda spec)

O `source nvm.sh` é bloqueado em worktrees. Na raiz do worktree, antes de tudo:

```
ln -s "$(git worktree list | head -1 | cut -d' ' -f1)/node_modules" node_modules
export PATH="$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" | grep '^v22' | tail -1)/bin:$PATH"
```

Arquivos do projeto (código, docs, specs, comandos) nunca citam o nome de quem desenvolve nem caminhos absolutos da máquina (exceção pedida: o nome da usuária, "Ana"/"Ana", nos textos do app): use caminhos relativos, `$HOME` ou comandos que descobrem o caminho.

### Spec de tarefa (o executor não tem seu contexto — seja completo)

```
Objetivo: <uma frase>
Arquivos: <criar/alterar — e só estes>
Contrato: <rotas, formato JSON, props, nomes de funções>
Regras: <regras de negócio e de UX que se aplicam, copiadas daqui>
Aceite: <o que precisa funcionar>
Verificação: <comando a rodar, ex.: npm test && npm run build>
```
