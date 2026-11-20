# Plano: funcionalidades da 2ª leva

Status: **concluído (2026-11-20).** Testado no navegador (390×844); falta validar no iPhone o `.ics` pelo Compartilhar e o CSV no Numbers.

## Escopo

| # | Funcionalidade | Onde |
|---|---|---|
| 1 + 24 | Busca (atividades e gastos) | lupa no topo de Hoje → `TelaBusca` |
| 2 | Lista de agenda no Mês (14 dias a partir do dia selecionado) | `TelaMes`, alternância Grade · Lista |
| 3 | Atividade de dia inteiro | formulário, listas, grade |
| 4 | Repetição semanal ou mensal | formulário, listas, menu "…" |
| 5 | Aviso de conflito de horário | formulário |
| 6 | Mover para… (outra data) | menu "…" |
| 7 | Adicionar ao Calendário do iPhone (`.ics` com alerta 15 min antes) | menu "…" |
| 8 | Orçamento mensal por categoria | formulário de categoria, cartões |
| 9 | Comparação com o mês anterior | total do mês |
| 10 | Duplicar gasto | formulário de gasto (edição) |
| 11 | Gastos fixos (todo mês) | formulário de gasto, botão "Lançar fixos" |
| 12 | Parcelamento no crédito | formulário de gasto (novo) |
| 13 | Fatura do cartão (por dia de fechamento) | cartão no início de Finanças |
| 14 | Exportar CSV | Relatório |
| 17 | Notas seguras (tipo `nota`) | aba Senhas |
| 20 | Lembrete de backup na tela Hoje | faixa no topo de Hoje → Ajustes |
| 22 | Uso de espaço | Ajustes |
| 25 | Desfazer exclusão (atividade e gasto, 5 s) | faixa na parte de baixo |

Fora: **21** (o iOS não deixa salvar arquivo sem toque) e **23** (o Safari do iPhone ignora `shortcuts` do manifest).

## Decisões

- **Repetição:** `repeticao` = `null | 'semanal' | 'mensal'`, sem data final. As ocorrências são calculadas na leitura (`dominio/recorrencia.js`), não gravadas. Mensal no dia 31 pula os meses mais curtos (como o iPhone). Pular um dia grava em `excecoes` (`'AAAA-MM-DD'`). Editar ou excluir mexe na série inteira. Mover não aparece em atividade que se repete.
- **Dia inteiro:** `dia_inteiro: true`, `inicio` = meia-noite local, `fim` = `null`. Na tela Hoje fica no grupo "Dia inteiro", acima de tudo. Não entra no aviso de conflito.
- **Conflito:** outra atividade (ou ocorrência) com horário que se sobrepõe. Sem fim, conta como 1 h. Só avisa, não impede salvar.
- **Busca:** título e descrição das atividades, descrição, notas e categoria dos gastos. Sem diferenciar maiúsculas nem acentos. As senhas ficam fora, porque a aba volta a bloquear ao sair (a aba Senhas tem busca própria).
- **Parcelas:** só ao criar um gasto no crédito, de 2 a 24×. O valor digitado é o **total**, dividido em centavos (a primeira parcela leva a sobra). Cada parcela fica num mês, no mesmo dia (limitado ao fim do mês), com `parcelas_id`, `parcela` e `parcelas`. Excluir uma parcela exclui todas.
- **Fixos:** "Repetir todo mês" grava `fixo_id`. No mês M (até o mês atual), os fixos do mês M−1 que ainda não estão em M aparecem como "Lançar N gastos fixos". Ao lançar, cada um vai no mesmo dia, com o mesmo `fixo_id`. Para parar, basta desmarcar no gasto do último mês. Limite aceito: pular um mês inteiro quebra a sequência.
- **Fatura:** dia de fechamento (1–28) em `localStorage` (`financas.fechamentoCartao`). Não vai no backup, e isso é aceito. A fatura atual é o período do dia seguinte ao fechamento anterior até o fechamento, só com gastos no crédito.
- **Orçamento:** `orcamento_centavos` só em categoria principal. Barra no cartão, que fica em `--danger` ao passar do limite.
- **CSV:** separador `;`, valor `1234,56`, BOM UTF-8 (abre direto no Excel/Numbers pt-BR). Exporta o período e o filtro do Relatório.
- **Nota segura:** `tipo: 'nota'` só tem título e notas. Não entra em senha fraca nem repetida.
- **Desfazer:** a faixa "Atividade excluída · Desfazer" fica 5 s na tela. Desfazer volta o registro com `deleted_at: null`. As senhas já têm Apagadas, então ficam fora.
- **Lembrete de backup:** a faixa aparece em Hoje quando o backup tem mais de 30 dias (ou nunca foi feito) e já existe algum dado. Tocar abre Ajustes.

## Execução

1. **Base (orquestrador):** campos novos em `validacao.js`, funções em `api.js`, `bancoLocal.contarTudo`, `dominio/recorrencia.js`, `servicos/compartilharArquivo.js`, `useFinancas` (vários gastos, parcelas, fechamento).
2. **Em paralelo, um worktree por tarefa, sem arquivos em comum:**
   - A (sonnet): listas de atividades (Hoje, Mês, Lista, agrupar), dia inteiro, repetição, faixa de backup, lupa.
   - B (sonnet): formulário de atividade (dia inteiro, repetição, conflito).
   - C (haiku): menu "…" (Mover para…, Pular este dia, Calendário/`.ics`).
   - D (sonnet): formulário de gasto, parcelas, fixos, duplicar, desfazer, `FluxoFinancas`.
   - E (haiku): início de Finanças (orçamento, comparação, fatura, botão de fixos) e formulário de categoria.
   - F (haiku): CSV no Relatório.
   - G (haiku): nota segura.
   - H (haiku): busca (`dominio/busca.js`, `TelaBusca`) e uso de espaço em Ajustes.
3. **Integração (orquestrador):** `App.jsx`, faixa de desfazer das atividades, merge, testes, build e teste no navegador (390×844).
