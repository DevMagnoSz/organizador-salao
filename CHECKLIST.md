# Checklist — Ateliê das Unhas

Fonte da verdade do progresso. Marque cada item **ao concluir** (não no fim da sessão).
Ao retomar: leia `CLAUDE.md` e este arquivo, rode `git worktree list` e `git log --oneline -5`, e continue do primeiro item não marcado.
Dúvidas de regra de negócio não bloqueiam: adote o que fizer mais sentido, registre em "Decisões" e siga.

## 1. Base (branch `main`)
- [x] Orquestração vira a skill `/orquestrador`
- [x] Remover aba Senhas e Atividades (Hoje/Mês/Busca antigos); Finanças continua
- [x] `dominio/horarios.js` — vagas, intervalo entre atendimentos, encaixe, sugestões, próximos horários, linha e ocupação do dia (com testes)
- [x] `dominio/pacotes.js` — venda, saldo derivado, uso automático no agendamento (com testes)
- [x] Validação + `servicos/api.js` (integridade: horário livre, saldo de pacote, exclusões) + IndexedDB v2
- [x] `hooks/useSalao.js`, paleta B (Nude e vinho) em `tokens.css`, `estilos/telas.css`, `App.jsx` com esboços das telas
- [x] Regras novas no `CLAUDE.md`
- [x] Massa de testes do salão (`npm run massa` → restaurar em Ajustes com a frase `massa-de-testes`)

## 2. Telas (worktrees em `.claude/worktrees/`, todas a partir da `main`)
Cada uma só mexe nos próprios arquivos; as specs completas estão na conversa do orquestrador. Se um worktree sumir sem commit, refaça a tarefa com a mesma lista de arquivos.
- [x] W1 Hoje + Agenda + `ListaDoDia` + `CartaoHorariosLivres` — branch `worktree-agent-a38e914589245d39b`
- [x] W2 Formulário de agendamento (sugestões, encaixe, pacote) + detalhe do atendimento (status, WhatsApp) — branch `worktree-agent-a811638a3ace2ce1f`
- [x] W3 Clientes (lista com busca, formulário, detalhe, vender pacote) + `dominio/clientes.js` com testes — branch `salao-clientes`
- [x] W4 Ajustes (serviços, pacotes, horário de atendimento, folgas e bloqueios; sem Senhas) — branch `salao-ajustes`

## 3. Integração (orquestrador)
- [x] Revisar o diff de cada branch contra a spec (arquivos permitidos, tokens, alvos de 44px, regras de horário)
- [x] Merge das 4 branches na `main`; `npm test && npm run build`
- [x] Revisão de UI com a skill `web-design-guidelines`
- [x] Teste no navegador com `webapp-testing` (390×844): restaurar a massa; agendar pela sugestão; remarcar; encaixe fora do expediente; pacote consumindo e devolvendo sessão; folga; intervalo entre atendimentos
- [x] Corrigir o que aparecer; commit
- [x] Remover worktrees e branches temporárias (`git worktree remove`, `git branch -d`)

## 4. Pendências conhecidas (depois)
- [x] Receita: regra em `dominio/receita.js` (testes) + seletor Receita · Gastos + esboço `TelaReceita` (contrato)
- [x] R1 Painel de receita (`TelaReceita`, `GraficoPizza`) — branch `receita-painel`
- [x] R2 `docs/` atualizado para o app do salão — branch `docs-salao`
- [x] Revisar, merge, `npm test && npm run build`, teste no navegador (390×844), remover worktrees
- [x] Ícone e nome do app: "Ateliê das Unhas" (curto "Ateliê"), ícone da unha em vinho e rosa

## Decisões (adotadas sem perguntar)
- Abas: Hoje · Agenda · Clientes · Finanças · Ajustes; Serviços, Pacotes, Horário e Folgas ficam em Ajustes.
- Pacote = sessões pagas antes com validade em dias; saldo derivado dos atendimentos (cancelado/faltou devolve).
- Intervalo entre atendimentos (padrão 0) não é cobrado antes do almoço, de bloqueio nem do fim do dia.
- Títulos com a serifa do iPhone (`ui-serif`) em vez da Fraunces: sem fonte baixada, o app funciona offline.
- Sem nome fixo na saudação: o app serve a qualquer profissional.
- Atendimento não se apaga; cancelado fica no histórico.

## 5. Vídeo de apresentação (`video/apresentacao.mp4`, fora do git)
- [x] Primeira versão (29 s), gravada do app com a massa de testes
- [x] Ocupar a tela inteira: página de 780×1688 com `zoom: 2` (o gravador do Playwright ignora `device_scale_factor`)
- [x] Encurtar para 20 s: abertura, Hoje, agendar pela sugestão, Agenda, Finanças (pizza e Ano), encerramento
- [x] Conferir os quadros e a duração (`ffprobe`), copiar para `video/apresentacao.mp4`
- [x] Guardar o roteiro em `scripts/gravar-video.py` + `npm run video` (massa → servidor → gravação → MP4 H.264 com `libopenh264`)

## 6. Cliente cadastrada sozinha no agendamento + revisão de simplicidade
- [x] Nome + telefone completo: cadastra em 5 s e já escolhe a cliente; "Agendar horário" cadastra junto se faltar
- [x] Primeiro uso: "Cadastrar serviço" no cartão de Hoje abre o formulário de serviço; sem "curta demais" sem serviços
- [x] Formulário de agendamento: botão "Agendar horário" embaixo, duração só depois do serviço, rola até o erro
- [x] Horário de atendimento: "período" no lugar de "faixa", "Sugerir horários a cada", botão Salvar embaixo
- [x] Tocar na aba atual volta ao começo dela
- [x] Teste no navegador (390×844): cadastro automático, agendar com cliente nova, primeiro uso, sem erros de página

## 7. Agendamento sem campo de duração + serviço avulso com pacote
- [x] Duração vem só dos serviços (campo removido; remarcar sem mexer mantém o tempo gravado)
- [x] "Cobrar avulso" / "Usar o pacote" por serviço: avulso cobra o preço e não gasta sessão (`montarItens`, com teste)
- [x] Teste no navegador: pacote válido → Cobrar avulso soma o preço; sem erros de página

## 8. Remover gastos (o app é só do salão)
- [x] Telas, componentes, hook, regras e validação de gastos/categorias/fixos/parcelas/CSV removidos
- [x] Finanças = só Receita (sem seletor Receita · Gastos); `variacao` foi para `receita.js`
- [x] `gastos` e `categorias_gastos` fora de `TABELAS` (não vão no backup; ficam no aparelho, como as tabelas antigas)
- [x] Massa sem gastos; docs e CLAUDE.md atualizados; teste no navegador sem erros

## 9. Agenda: visão Mês
- [x] Seletor Semana · Mês; calendário do mês com ponto nos dias com atendimento (`semanasDoMes`, com teste)
- [x] Teste no navegador: troca de mês, seleção de dia, volta do atendimento mantém Mês, sem rolagem lateral
