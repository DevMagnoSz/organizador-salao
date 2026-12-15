# Ateliê das Unhas

Agenda de uma manicure (uma única profissional, um único usuário) em PWA, usada no iPhone a partir da tela de início: clientes, serviços, pacotes e, principalmente, o agendamento com cálculo de horários livres. **100% local:** os dados ficam só no aparelho (IndexedDB); não há servidor de aplicação. Ver `docs/plano-app-local.md`.

## Stack (decidida — não rediscutir sem motivo novo)

- **Sem servidor.** Build estático (Vite) publicado no GitHub Pages pelo workflow `.github/workflows/publicar.yml`. Node 22 (`.nvmrc`) só para build e testes.
- **Frontend:** Vite + React, `vite-plugin-pwa` em modo `injectManifest` (SW próprio em `web/sw.js`, só guarda os arquivos do app). `base: './'` — funciona em qualquer subpasta.
- **Dados:** IndexedDB nativo (`web/src/servicos/bancoLocal.js`), sem Dexie — menos código carregado. Carimbos (`updated_at`) em UTC (ISO 8601); dia do atendimento em `AAAA-MM-DD` local e horário em minutos desde 00:00.
- **Backup:** arquivo `.json` criptografado (gzip + AES-GCM, chave por PBKDF2 da frase-senha) em `dominio/backup.js`; salvo pelo Compartilhar do iOS no app Arquivos. Restaurar substitui tudo.
- **Sem login e sem notificações** (decisão da usuária): a proteção é o bloqueio do iPhone; não há lembretes automáticos (o lembrete à cliente sai pelo WhatsApp, com um toque).
- **CSS:** CSS puro com variáveis. Sem biblioteca de componentes até haver motivo real.
- **Testes:** `node:test`, só para lógica (`web/src/dominio/*.test.js`).

## Arquitetura

SOLID e fácil manutenção, sem abstração especulativa: cada arquivo tem uma responsabilidade; dependências entram pelo construtor (ou por props, no front) e são montadas num único ponto.

**Nomes em português:** classes, métodos, funções, variáveis, props e arquivos (`listarClientes`, `aoSalvar`, `vagasDoDia`). Exceções: APIs de bibliotecas (`express`, `Router`, `useState`) e a convenção obrigatória do React para hooks (`useSalao`).

**Frontend (`web/src/`)** — separado por responsabilidade:

```
web/src/
├── main.jsx · App.jsx        # App só decide qual tela mostrar e liga as telas ao estado
├── telas/                    # uma tela por arquivo; recebem dados e callbacks (aoSalvar, aoCancelar) por props, nunca chamam a API
├── componentes/              # peças visuais reutilizáveis
├── dominio/                  # funções puras (horarios.js, pacotes.js, validacao.js, backup.js) — testáveis com node:test
├── hooks/                    # useSalao, useFinancas, useBackup: estado e ações
├── servicos/api.js           # único ponto que lê/grava dados (valida e aplica as regras de integridade)
├── servicos/bancoLocal.js    # IndexedDB: abrir, transação, exportar/substituir tudo
└── estilos/                  # tokens.css (cores), telas.css (peças comuns), formulario.css
```

CSS de cada tela ou componente fica ao lado dele (`TelaHoje.css`).

## Regras de negócio

1. **Horários (núcleo, `dominio/horarios.js`, com testes).** Dia = `AAAA-MM-DD`; horário = minutos desde 00:00.
   - Expediente (`configuracoes`, id `expediente`): por dia da semana (0 = domingo) uma lista de faixas `{inicio, fim}` (até 4, em ordem, sem sobrepor; o almoço é o vão entre duas faixas). Padrão: seg.–sex. 9–12 e 13–19, sáb. 8–14, dom. fechado. `passo_min` (5 · 10 · 15 · 20 · 30; padrão 15) alinha as sugestões. `intervalo_min` (0–60; padrão 0) = limpeza/preparo depois de cada atendimento.
   - Folga (`folgas`, o id é o dia): o dia inteiro fechado; férias = vários dias de uma vez. Bloqueio (`bloqueios`): trecho de um dia (`data`, `inicio_min`, `fim_min`, `motivo`).
   - Vagas do dia = faixas do expediente − folga − bloqueios − atendimentos (só `agendado` e `concluido` ocupam; `cancelado` e `faltou` liberam) − o intervalo depois de cada atendimento. Antes de um bloqueio, do almoço ou do fim do expediente não precisa sobrar intervalo.
   - Cabe = o atendimento inteiro (`inicio` a `inicio + duracao`) dentro de uma vaga. Nunca termina depois da meia-noite.
   - Sugestão: horários alinhados ao passo dentro das vagas, mais o começo e o fim exato de cada vaga (encaixe sem buraco). Recomendados (em destaque): os que encostam no começo ou no fim de uma vaga, e o primeiro do dia. Hoje não sugere o que já passou.
   - Próximos horários livres (cartão da tela Hoje): os 3 primeiros recomendados a partir de agora, até 14 dias à frente, para o serviço escolhido (padrão: o mais agendado; sem histórico, o primeiro).
   - Linha do dia: atendimentos, bloqueios e vagas em ordem; cada vaga diz o serviço mais longo que cabe nela ("cabe Mão + pé") ou "curta demais". Ocupação do dia = (expediente sem bloqueios − vagas) / (expediente sem bloqueios).
   - Encaixe: horário fora do expediente, em folga, em bloqueio, sem o intervalo ou sobreposto a outra cliente só grava com `encaixe: true`, depois de o formulário mostrar o motivo e a usuária confirmar ("Encaixar mesmo assim"). A regra é conferida também em `servicos/api.js`.
2. **Cliente** (`clientes`): `id`, `nome` (obrigatório), `telefone` (só dígitos, com DDD, 10–11; aceita colar com +55, espaços e traços), `observacoes` (alergias, preferências), `updated_at`, `deleted_at`. Busca por nome ou telefone sem diferenciar maiúsculas nem acentos; lista em ordem alfabética. Excluir é lógico e só pode sem horário `agendado` de hoje em diante. O detalhe mostra próximos horários, histórico, total gasto (concluídos), faltas e pacotes com saldo.
3. **Serviço** (`servicos`): `id`, `nome` (único entre os não apagados), `duracao_min` (5–480, de 5 em 5), `preco_centavos` (inteiro ≥ 0), `ativo` (inativo some da escolha no agendamento), `updated_at`, `deleted_at`. Excluir é lógico e não pode se estiver num pacote.
4. **Pacote** (`pacotes`): N sessões pagas antes, com validade. `id`, `nome` (único), `itens` [`{servico_id, quantidade 1–50}`], `preco_centavos` (> 0), `validade_dias` (1–730), `ativo`, `updated_at`, `deleted_at`. O formulário mostra "Avulso R$ X · economia R$ Y".
   - Venda (`pacotes_clientes`): cópia do pacote no dia da venda — `cliente_id`, `pacote_id`, `nome`, `itens`, `preco_centavos`, `inicio`, `fim` (= início + validade, exclusivo), `cancelado`. Editar o pacote não muda vendas.
   - Saldo derivado (nunca gravado): cada item de atendimento com `pacote_cliente_id` usa uma sessão enquanto o atendimento for `agendado` ou `concluido`; cancelar ou "faltou" devolve.
   - No agendamento, cada serviço usa automaticamente uma sessão de um pacote válido da cliente no dia (o que vence antes primeiro), com preço 0; sem saldo, cobra o preço do serviço e o formulário avisa.
   - Avulso mesmo com pacote: no serviço que usaria sessão, "Cobrar avulso" cobra o preço do serviço e não gasta sessão ("Usar o pacote" desfaz). Regra em `montarItens(…, avulsos)`.
5. **Agendamento** (`agendamentos`): `id`, `cliente_id`, `data`, `inicio_min`, `duracao_min`, `itens` [`{servico_id, nome, duracao_min, preco_centavos, pacote_cliente_id}`] (cópia do serviço no momento), `status` (`agendado` → `concluido` | `cancelado` | `faltou`), `encaixe`, `observacoes`, `updated_at`.
   - Duração = soma dos tempos cadastrados nos serviços (não se digita no agendamento; remarcar sem mexer nos serviços mantém a gravada). Preço = soma dos itens.
   - Fluxo: cliente (ou cadastrar na hora, só nome e telefone) → serviços → dia → horário sugerido em destaque (ou "Outro horário") → "Agendar horário" (botão grande no fim do formulário; "Salvar" no topo faz o mesmo).
   - Cliente nova no agendamento: com nome e telefone completo (10–11 números), 5 s depois da última tecla ela é cadastrada sozinha e já fica escolhida ("Cliente cadastrada e escolhida."). "Cadastrar agora" não espera; "Agendar horário" com a cliente ainda não cadastrada cadastra junto.
   - Erro do formulário leva a tela até a mensagem.
   - Detalhe: Concluir, Faltou, Cancelar (confirmação de segundo toque), Remarcar (abre o formulário), WhatsApp da cliente (mensagem de confirmação pronta com dia, hora e serviços). Mudança de status mostra "… · Desfazer" por 5 s.
   - Não se apaga atendimento: cancelado fica no histórico.
6. Navegação por abas: Hoje · Agenda · Clientes · Finanças · Ajustes. O + flutuante (Hoje e Agenda) abre um agendamento: em Hoje, para hoje; em Agenda, no dia selecionado. Tocar na aba em que já está volta ao começo dela.
   - Primeiro uso (sem serviços): o cartão de Hoje explica e tem "Cadastrar serviço", que abre o formulário de serviço em Ajustes.
   - Hoje: "Bom dia/Boa tarde/Boa noite", data, cartão vinho "Próximos horários livres" (serviço + 3 horários; tocar abre o agendamento preenchido), resumo (clientes, R$ previsto, tempo livre) e a linha do dia, com o próximo atendimento em destaque. Atendimentos que já passaram e ainda estão `agendado` mostram "Concluir".
   - Agenda: faixa da semana (‹ ›, tocar no dia), "Hoje", seletor de data nativo, ocupação do dia e a linha do dia. Folga aparece como "Folga" com o motivo.
   - Ajustes: Serviços, Pacotes, Horário de atendimento, Folgas e bloqueios, Backup, Armazenamento.
7. Backup e dados: tudo só neste iPhone (ver 8 e 9).
8. Exclusão de cliente, serviço, pacote e gasto é lógica (`deleted_at`).
9. Ajustes mostra a data do último backup e alerta após 30 dias sem backup, mostra o uso de espaço (quantidade de registros por tipo e MB); pede ao iOS armazenamento persistente (`navigator.storage.persist()`). Exportar pede frase-senha (mín. 8 caracteres, digitada duas vezes); restaurar substitui tudo, com confirmação de segundo toque. A data do último backup fica em `localStorage`.
   - Versão nova do app: o service worker baixa e espera; o topo mostra "Nova versão disponível." com Atualizar (`hooks/useAtualizacao.js`).

10. Finanças — gastos (aba Finanças, visão Gastos).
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

11. Finanças — receita (aba Finanças abre na visão Receita; seletor Receita · Gastos no topo). Regra em `dominio/receita.js`, com testes.
    - Só conta atendimento `concluido`, no dia do atendimento (`data`). `agendado`, `cancelado` e `faltou` não entram.
    - Item avulso vale o `preco_centavos` gravado no item. Sessão de pacote vale o preço da venda ÷ total de sessões da venda (arredondado por sessão); venda cancelada vale 0. A venda do pacote em si não entra (a receita aparece conforme as sessões são feitas).
    - Períodos: Semana (domingo a sábado) · Mês · Trimestre · Semestre · Ano, com ‹ › e comparação com o período anterior.
    - Painel: total do período e variação; atendimentos, ticket médio (total ÷ atendimentos) e taxa de faltas (faltou ÷ (concluído + faltou)); evolução em colunas (dias na semana e no mês, semanas no trimestre, meses no semestre e no ano); pizza por serviço (5 maiores + "Outros", com legenda de nome, valor e %); avulso × pacote; clientes que mais renderam (barras); dias da semana mais fortes (barras).
    - Cores dos gráficos (validadas para daltonismo, nesta ordem, nunca cicladas): `--serie-1` `#9a3c4c` · `--serie-2` `#00866f` · `--serie-3` `#c98a1a` · `--serie-4` `#3a6cc8` · `--serie-5` `#e0705e`; "Outros" em `--serie-outros` `#b3a6a2`. O texto fica nas cores de texto, nunca na da série; a identidade nunca é só pela cor (legenda com nome).

Fora do escopo por enquanto: mais de uma profissional, agendamento pela própria cliente (página pública), lembrete automático, agendamento recorrente.

## Persona

Manicure que trabalha sozinha. Usa o app no iPhone entre uma cliente e outra, muitas vezes com uma mão só (a outra com esmalte).
Precisa marcar um horário em poucos toques enquanto a cliente está na frente dela ou no WhatsApp, e ver de relance o dia e onde ainda cabe alguém.
Visual de salão: tons de rosa nude e vinho, elegante e profissional — nada infantil (sem ícones fofos, glitter, floral).

## Design

Base visual: skill taste em `.agents/skills/design-taste-frontend/`, usada **só** por estes arquivos, lidos pelo caminho:

- `library/palettes.json` — paletas; `library/type.json` — pares de fontes
- `references/system.md` — tokens, botões, formulários, acessibilidade
- `references/motion.md` — hover/toque, `prefers-reduced-motion`

Não usar dela (é feita para landing pages): hero, "uma seção por tela", fotografias, momentos, efeitos, cenas, `gate.mjs`, `consistency.mjs`, `copy-lint`, `deal.mjs`. Não registrar a skill em `.claude/skills/`.
Valem as regras gerais: um sistema visual só, sem violeta, contraste de texto, alvos de 44px.

### Paleta

Uma paleta só, **Nude e vinho** (Plaster and rose, de `library/palettes.json`), só tema claro. Valores em `web/src/estilos/tokens.css`.

### Tokens

Toda cor vem destes tokens; nada de cor literal em componente.

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#f6f0eb` | fundo da tela (gesso) |
| `--surface` | `#ffffff` | campos, cartões |
| `--surface-2` | `#ebe0d9` | painel rosado: vagas, áreas secundárias |
| `--ink` | `#2c2325` | texto principal |
| `--muted` | `#6a5d5e` | texto secundário, horários, rótulos de grupo |
| `--accent` | `#9a3c4c` | vinho: botão principal, cartão de horários livres, botão +, seleção |
| `--accent-ink` | `#ffffff` | texto sobre `--accent` |
| `--accent-texto` | `#7e2f3d` | vinho escuro para texto sobre `--surface-2` |
| `--accent-2` / `--accent-2-ink` | `#ad5263` / `#f6e4e7` | chips e texto claro sobre o cartão vinho |
| `--danger` | `#c4301c` | erros, cancelar, excluir |
| `--line` | `color-mix(in srgb, var(--ink) 10%, transparent)` | divisórias |

- `<meta name="theme-color">` e cores do manifest com o `--bg` (`#f6f0eb`).
- Fontes sem download (o app funciona offline): títulos de tela com serifa pela `ui-serif` (a "New York" do iPhone), no lugar da Fraunces da proposta; o resto com a do sistema (San Francisco).
- Escala: título da tela 34px/500 serifa; título do card 22px/600; texto 16px; meta 14px; rótulo de grupo 13px/600 maiúsculo com `letter-spacing: .04em`.
- Raio: 16px cards, 20px botões e campos (`--raio-controle`), 99px chips. Espaçamento lateral 20px.
- Peças comuns em `estilos/telas.css` (`.tela`, `.tela__titulo`, `.tela__barra`, `.botao-texto`, `.rotulo-grupo`, `.cartao-lista`, `.linha`, `.ajuda`, `.vazio`, `.erro`, `.chip`, `.botao-primario`, `.botao-secundario`, `.botao-perigo`, `.numero`) e `estilos/formulario.css` (`.formulario`, `__barra`, `__titulo`, `__botao-barra`, `__campos`, `__campo`, `__erro`, `__segmentos`).
- Movimento: só toque (`:active` com `scale(.98)`, 120ms); nada anima com `prefers-reduced-motion`.

## Diretrizes de UX (iPhone primeiro)

- Layout mobile-first; respeitar `env(safe-area-inset-*)`; ações principais ao alcance do polegar (parte inferior).
- Alvos de toque ≥ 44px. Inputs com fonte ≥ 16px (evita zoom do iOS).
- Inputs nativos (`date`, `time`, `checkbox`, `select`) em vez de pickers customizados.
- Fonte do sistema (a do iPhone); só tema claro.
- Feedback imediato: a UI lê do IndexedDB, nada de spinner para dado local.
- Estados vazios com orientação ("Nenhuma cliente hoje — toque em + para agendar").
- Poucas telas, sem modais aninhados; voltar sempre óbvio.

## Convenções do repositório

- Orquestração (delegar ao `executor`, worktrees, specs): skill `/orquestrador` (`.claude/skills/orquestrador/`). Progresso em `CHECKLIST.md`: ao retomar uma sessão, continue do primeiro item não marcado.
- Arquivos do projeto (código, docs, specs, comandos) nunca citam o nome de quem desenvolve nem caminhos absolutos da máquina : use caminhos relativos, `$HOME` ou comandos que descobrem o caminho.
