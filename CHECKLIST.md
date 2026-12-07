# Checklist — Agenda do salão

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
- [ ] W1 Hoje + Agenda + `ListaDoDia` + `CartaoHorariosLivres` — branch `worktree-agent-a38e914589245d39b`
- [ ] W2 Formulário de agendamento (sugestões, encaixe, pacote) + detalhe do atendimento (status, WhatsApp) — branch `worktree-agent-a811638a3ace2ce1f`
- [ ] W3 Clientes (lista com busca, formulário, detalhe, vender pacote) + `dominio/clientes.js` com testes — branch `salao-clientes`
- [ ] W4 Ajustes (serviços, pacotes, horário de atendimento, folgas e bloqueios; sem Senhas) — branch `salao-ajustes`

## 3. Integração (orquestrador)
- [ ] Revisar o diff de cada branch contra a spec (arquivos permitidos, tokens, alvos de 44px, regras de horário)
- [ ] Merge das 4 branches na `main`; `npm test && npm run build`
- [ ] Revisão de UI com a skill `web-design-guidelines`
- [ ] Teste no navegador com `webapp-testing` (390×844): restaurar a massa; agendar pela sugestão; remarcar; encaixe fora do expediente; pacote consumindo e devolvendo sessão; folga; intervalo entre atendimentos
- [ ] Corrigir o que aparecer; commit
- [ ] Remover worktrees e branches temporárias (`git worktree remove`, `git branch -d`)

## 4. Pendências conhecidas (depois)
- [ ] Receita dos atendimentos concluídos em Finanças (hoje só gastos)
- [ ] Ícone e nome do app (ainda "E" da agenda antiga)
- [ ] `docs/` ainda descreve o app antigo

## Decisões (adotadas sem perguntar)
- Abas: Hoje · Agenda · Clientes · Finanças · Ajustes; Serviços, Pacotes, Horário e Folgas ficam em Ajustes.
- Pacote = sessões pagas antes com validade em dias; saldo derivado dos atendimentos (cancelado/faltou devolve).
- Intervalo entre atendimentos (padrão 0) não é cobrado antes do almoço, de bloqueio nem do fim do dia.
- Títulos com a serifa do iPhone (`ui-serif`) em vez da Fraunces: sem fonte baixada, o app funciona offline.
- Sem nome fixo na saudação (o app não é mais pessoal da Ana).
- Atendimento não se apaga; cancelado fica no histórico.
