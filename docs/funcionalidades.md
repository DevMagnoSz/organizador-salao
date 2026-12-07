# Funcionalidades

Guia do app por aba. As regras de negócio completas estão em `CLAUDE.md`; aqui fica o que a usuária vê e onde o código está.

Navegação: **Hoje · Agenda · Clientes · Finanças · Ajustes**. O **+** flutuante (em Hoje e Agenda) abre um agendamento: em Hoje, para hoje; em Agenda, no dia selecionado.

## Hoje

- Saudação ("Bom dia", "Boa tarde" ou "Boa noite"), data e um cartão vinho **Próximos horários livres**: o serviço escolhido e os 3 primeiros horários recomendados a partir de agora, até 14 dias à frente. Tocar em um horário abre o agendamento já preenchido.
- Resumo: clientes do dia, valor previsto e tempo livre.
- Linha do dia: atendimentos, bloqueios e vagas em ordem. O próximo atendimento fica em destaque.
- Atendimento que já passou e continua `agendado` mostra **Concluir**.

Código: `web/src/telas/TelaHoje.jsx`, `web/src/componentes/CartaoHorariosLivres.jsx`.

## Agenda

- Faixa da semana (‹ ›, tocar no dia), botão **Hoje** e seletor de data nativo.
- Ocupação do dia e a linha do dia (igual à de Hoje).
- Folga aparece como "Folga", com o motivo.

Código: `web/src/telas/TelaAgenda.jsx`.

### Agendamento

Fluxo do formulário: cliente (ou cadastrar na hora, só com nome e telefone) → serviços → dia → horário sugerido em destaque, ou "Outro horário" → salvar.

- **Duração** = soma dos serviços. Pode ser editada (de 5 em 5 min) para clientes mais demoradas. **Preço** = soma dos itens.
- **Detalhe do agendamento:** Concluir, Faltou, Cancelar (confirmação de segundo toque), Remarcar (abre o formulário) e WhatsApp da cliente (mensagem pronta com dia, hora e serviços).
- Mudança de status mostra "… · Desfazer" por 5 s.
- Atendimento cancelado ou com falta fica no histórico. Não se apaga.

Código: `web/src/telas/TelaFormularioAgendamento.jsx`, `web/src/telas/TelaDetalheAgendamento.jsx`.

## Como os horários são calculados

Regras em `web/src/dominio/horarios.js`, com testes em `horarios.test.js`. Dia = `AAAA-MM-DD`; horário = minutos desde 00:00.

**Expediente.** Por dia da semana (0 = domingo), uma lista de faixas `{inicio, fim}`: até 4, em ordem, sem sobrepor. O almoço é o vão entre duas faixas. Padrão: seg. a sex. 9–12 e 13–19; sáb. 8–14; dom. fechado.

**Passo.** `passo_min` (5, 10, 15, 20 ou 30; padrão 15) alinha as sugestões.

**Intervalo.** `intervalo_min` (0 a 60; padrão 0) é a limpeza e o preparo depois de cada atendimento.

**Folga e bloqueio.**
- Folga: o dia inteiro fechado. Férias são vários dias de uma vez.
- Bloqueio: um trecho de um dia (início, fim e motivo).

**Vagas do dia** = faixas do expediente − folga − bloqueios − atendimentos − intervalo depois de cada atendimento.
- Só `agendado` e `concluido` ocupam o horário. `cancelado` e `faltou` liberam.
- Antes de um bloqueio, do almoço ou do fim do expediente, não precisa sobrar intervalo.

**Cabe.** O atendimento inteiro (início até início + duração) precisa caber numa vaga. Nunca termina depois da meia-noite.

**Sugestões.**
- Horários alinhados ao passo dentro das vagas, mais o começo e o fim exato de cada vaga (encaixe sem buraco).
- **Recomendados** (em destaque): os que encostam no começo ou no fim de uma vaga, e o primeiro do dia.
- Hoje não sugere horário que já passou.

**Linha do dia.** Cada vaga diz o serviço mais longo que cabe nela ("cabe Mão + pé") ou "curta demais".

**Ocupação do dia** = (expediente sem bloqueios − vagas) ÷ (expediente sem bloqueios).

**Encaixe.** Horário fora do expediente, em folga, em bloqueio, sem o intervalo ou sobreposto a outra cliente só grava com `encaixe: true`. Antes, o formulário mostra o motivo e a usuária confirma em **Encaixar mesmo assim**. A mesma regra é conferida em `web/src/servicos/api.js`.

**Serviço padrão do cartão.** O mais agendado. Sem histórico, o primeiro da lista.

## Clientes

- Cadastro: nome (obrigatório) e telefone. O telefone aceita colar com +55, espaços e traços; ficam só os dígitos, com DDD (10 ou 11).
- Observações: alergias, preferências.
- Busca por nome ou telefone, sem diferenciar maiúsculas nem acentos. Lista em ordem alfabética.
- Detalhe: próximos horários, histórico, total gasto (atendimentos concluídos), faltas e pacotes com saldo.
- Excluir é lógico e só é permitido sem horário `agendado` de hoje em diante.

Código: `web/src/telas/clientes/`, regras em `web/src/dominio/clientes.js`.

## Pacotes

Pacote são N sessões pagas antes, com validade. Ajustes → **Pacotes** cadastra o modelo: nome (único), itens (serviço e quantidade de 1 a 50), preço (maior que zero) e validade em dias (1 a 730). O formulário mostra "Avulso R$ X · economia R$ Y".

**Venda.** Vender um pacote a uma cliente grava uma cópia dele no dia da venda: itens, preço, início e fim (início + validade, sem incluir o fim). Editar o modelo depois não muda as vendas.

**Saldo.** Não é gravado; é calculado.
- Cada item de atendimento com `pacote_cliente_id` usa uma sessão enquanto o atendimento estiver `agendado` ou `concluido`.
- Cancelar ou marcar "faltou" devolve a sessão.

**No agendamento**, cada serviço usa sozinho uma sessão de um pacote válido da cliente no dia, começando pelo que vence antes. A sessão sai com preço 0. Sem saldo, cobra o preço do serviço e o formulário avisa.

Código: `web/src/dominio/pacotes.js`, `web/src/telas/ajustes/TelaPacotes.jsx`.

## Finanças

A aba abre na visão **Receita**. No topo, o seletor **Receita · Gastos** troca de visão.

### Receita

Regra em `web/src/dominio/receita.js`, com testes em `receita.test.js`.

- Só conta atendimento `concluido`, no dia do atendimento. `agendado`, `cancelado` e `faltou` não entram.
- **Item avulso** vale o preço gravado no item.
- **Sessão de pacote** vale o preço da venda dividido pelo total de sessões (arredondado por sessão). Venda cancelada vale 0. A venda em si não entra: a receita aparece conforme as sessões são feitas.
- **Períodos:** Semana (domingo a sábado) · Mês · Trimestre · Semestre · Ano, com ‹ › e comparação com o período anterior.
- **Painel:**
  - total do período e variação;
  - atendimentos, ticket médio (total ÷ atendimentos) e taxa de faltas (faltou ÷ (concluído + faltou));
  - evolução em colunas (dias na semana e no mês, semanas no trimestre, meses no semestre e no ano);
  - pizza por serviço (5 maiores e "Outros", com legenda de nome, valor e %);
  - avulso × pacote;
  - clientes que mais renderam;
  - dias da semana mais fortes.
- **Cores dos gráficos** (validadas para daltonismo, nesta ordem): `--serie-1` a `--serie-5`, e `--serie-outros` para "Outros". Os gráficos são CSS puro. O texto nunca usa a cor da série, e a identidade também aparece na legenda.

Código: `web/src/telas/financas/TelaReceita.jsx`.

### Gastos

Gasto do salão: valor (em centavos, nunca ponto flutuante), data, forma de pagamento (débito, crédito ou Pix), categoria, descrição opcional e notas. Sem descrição, a lista mostra o nome da categoria.

- **Tela inicial de Gastos:** seletor de mês, total do mês com variação contra o mês anterior, cartão "Todos" e um cartão por categoria com o total do mês. Botão **Relatório**.
- **Lista:** agrupada por dia (mais recente primeiro), com o total do dia. Numa categoria com subcategorias, há subtotais por subcategoria no topo.
- **Categorias:** criadas pela usuária, em dois níveis (categoria › subcategoria). Nome único entre irmãs, sem diferenciar maiúsculas nem acentos. Subcategoria não tem filhas. Apagar uma categoria apaga as subcategorias; os gastos ficam em "Sem categoria".
- **Seletor de categoria:** no gasto novo, começa com "Mais usadas" (as 3 com mais gastos).
- **Orçamento:** opcional, só em categoria principal. A barra no cartão fica em vermelho ao passar do limite.
- **Duplicar:** no formulário de edição, abre um gasto novo igual, com a data de hoje.
- **Excluir:** lógico, com confirmação de segundo toque. Não há lixeira.

**Parcelado** (só ao criar, no crédito, de 2× a 24×). O valor digitado é o total, dividido em centavos; a 1ª parcela leva a sobra. Uma parcela por mês, no mesmo dia (limitado ao fim do mês). Excluir uma exclui todas.

**Fixo** ("Repetir todo mês").
- No mês M (até o atual), os fixos lançados antes de M e que faltam em M aparecem como "Lançar N gastos fixos".
- Lançar copia cada um no mesmo dia, com o mesmo `fixo_id`.
- O último lançamento de cada `fixo_id` é o modelo.
- Limite aceito: pular um mês inteiro quebra a sequência.

**Gastos fixos** (tela a partir do cartão da tela inicial, com quantidade e total por mês).
- Lista agrupada pela categoria, com a subcategoria na linha e o dia do mês em destaque.
- **+** cria já com "Repetir todo mês". Tocar edita o último lançamento.
- **×** (ou desmarcar no formulário) para de repetir: tira o `fixo_id` de todos os lançamentos. Os gastos continuam, e há Desfazer.

**Fatura do cartão.** Dia de fechamento (1 a 28), guardado em `localStorage` (`financas.fechamentoCartao`) e fora do backup, por escolha. A fatura atual soma os gastos no crédito do dia seguinte ao fechamento anterior até o fechamento.

**Relatório.**
- Período Mês ou Ano, com ‹ ›. Agrupa por Categoria, Subcategoria, Pagamento ou Tempo (dias no mês, meses no ano), com filtro de categoria.
- Gráfico em barras horizontais (valor e %) para grupos, e colunas para tempo.
- **Exportar CSV** do período e do filtro: separador `;`, valor `1234,56`, BOM UTF-8 (abre direto no Excel ou no Numbers em português).

Código: `web/src/telas/financas/`, regras em `web/src/dominio/financas.js`, `fixos.js`, `parcelas.js`, `csv.js` e `resumoFinancas.js`.

## Ajustes

- **Serviços:** nome (único), duração (5 a 480 min, de 5 em 5), preço e ativo. Serviço inativo some da escolha no agendamento. Excluir é lógico e não pode se o serviço estiver num pacote.
- **Pacotes:** ver a seção Pacotes acima.
- **Horário de atendimento:** faixas por dia da semana, passo e intervalo (ver "Como os horários são calculados").
- **Folgas e bloqueios:** folga de um ou vários dias, e bloqueio de um trecho do dia.
- **Backup:** exportar e restaurar, com frase-senha. Mostra a data do último backup e alerta após 30 dias.
- **Armazenamento:** quantidade de registros por tipo e espaço em MB. Pede ao iOS armazenamento persistente.

Código: `web/src/telas/ajustes/`, `web/src/componentes/SecaoBackup.jsx`, `web/src/dominio/backup.js`.
