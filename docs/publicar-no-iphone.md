# Publicar e instalar no iPhone

O app é 100% local: os dados ficam só no iPhone (IndexedDB). A hospedagem só entrega os arquivos do app para instalar e atualizar; nenhum dado passa por ela.

Escolha **uma** das opções e não troque depois: cada endereço tem um banco de dados separado no aparelho.

| | GitHub Pages | Cloudflare Pages |
|---|---|---|
| Repositório privado grátis | não | sim |
| Publica sozinho a cada push | sim (workflow já pronto) | sim (configurado no painel) |
| Publicar sem repositório | não | sim (`wrangler`) |
| Endereço | `<usuario>.github.io/<repositorio>/` | `<projeto>.pages.dev` |

O build usa caminhos relativos, então funciona igual nas duas.

## Opção A — GitHub Pages

1. **Crie o repositório** no GitHub (ex.: `agenda-do-salao`), **público** e vazio.
   - O GitHub Pages gratuito só funciona com repositório público. Os dados não vão para lá, mas o código vai, incluindo os textos do app.
2. **Envie o código:**
   ```
   git remote add origin https://github.com/<seu-usuario>/<repositorio>.git
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Source → GitHub Actions**.
4. Na aba **Actions**, o workflow **Publicar** (`.github/workflows/publicar.yml`) roda os testes, faz o build e publica.
   - Se a primeira execução falhou por ter rodado antes do passo 3, use **Run workflow**.
   - Endereço: `https://<seu-usuario>.github.io/<repositorio>/`.
5. **Atualizar:** `git push` na `main` publica sozinho.

## Opção B — Cloudflare Pages

### B1. Ligada ao GitHub (publica a cada push)

1. Envie o código para um repositório no GitHub. Aqui ele **pode ser privado**.
2. No painel da Cloudflare: **Workers & Pages → Create → Pages → Import an existing Git repository**. Se o painel sugerir "Workers", procure a opção de **Pages**.
3. Autorize o acesso ao GitHub e escolha o repositório.
4. Configure o build:
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `web/dist`
   - Variável de ambiente: `NODE_VERSION` = `22`
5. **Save and Deploy.** Endereço: `https://<nome-do-projeto>.pages.dev`.
6. **Atualizar:** `git push` na `main` publica sozinho. Pushes em outras branches geram endereços de prévia, cada um com um banco separado (bom para testar sem mexer nos dados do app principal).

### B2. Sem GitHub (envio manual)

Do computador, com uma conta na Cloudflare:

```
npm run build
npx wrangler pages deploy web/dist --project-name <nome-do-projeto>
```

Na primeira vez, o comando abre o navegador para fazer login. Para atualizar, rode os dois comandos de novo.

> Usando a Cloudflare com o código no GitHub, o workflow `.github/workflows/publicar.yml` (que publica no GitHub Pages) vai falhar a cada push. Deixe-o só com os passos de teste ou apague-o.

## Instalar no iPhone

1. Abra o endereço publicado no **Safari** (precisa ser o Safari).
2. Toque em **Compartilhar** (o quadrado com a seta para cima, na barra de baixo).
3. Role a lista e toque em **Adicionar à Tela de Início**.
4. Confira o nome ("Ateliê", nome curto do app; o nome completo é "Ateliê das Unhas") e toque em **Adicionar**. O ícone aparece na Tela de Início.
5. Abra o app **sempre pelo ícone**: ele abre em tela cheia e funciona sem internet.
6. Logo no início: **Ajustes → Backup → Fazer backup**, defina a frase-senha e toque em **Salvar → "Salvar em Arquivos"**, de preferência no iCloud Drive.

## Como chegam as atualizações

1. Ao abrir o app (ou voltar para ele) com internet, ele confere se há versão nova e baixa em segundo plano.
2. Aparece no topo a faixa **"Nova versão disponível."** com o botão **Atualizar**.
3. Tocando em **Atualizar**, o app recarrega já na versão nova. Se ignorar, a versão nova entra quando o app for fechado de vez e aberto de novo.

A atualização troca só o código do app: os dados no aparelho não são tocados.

## Instalar no Android (para testar)

1. Abra o endereço no **Chrome**.
2. Toque no menu **⋮** → **Instalar app** (ou **Adicionar à tela inicial**) → **Instalar**.
3. Abra pelo ícone. No Android, o Chrome e o app instalado usam o mesmo banco.

O arquivo de backup funciona nos dois: dá para fazer backup num aparelho e restaurar no outro (restaurar troca tudo o que está no aparelho de destino).

## Cuidados

- **Ícone e Safari não compartilham dados.** O que for digitado numa aba do Safari não aparece no app da Tela de Início. Use só o ícone.
- **Não mude o endereço** (nome do repositório ou do usuário). Cada endereço tem um banco separado. Se precisar mudar: faça backup, instale pelo endereço novo e restaure.
- **Apagar o ícone apaga os dados.** Trocar de iPhone também, se não houver backup. Ajustes avisa quando faz mais de 30 dias sem backup.
- **A frase-senha do backup não tem recuperação.** Sem ela, o arquivo não abre.

## Massa de testes

Uma massa de dados fictícios (clientes, serviços, pacotes, atendimentos e gastos) para testar o app sem usar os dados reais.

1. No computador, na raiz do projeto:
   ```
   npm run massa
   ```
   Gera `massa-de-dados.json` (backup criptografado, frase-senha `massa-de-testes`). As datas são relativas a hoje, então a massa fica sempre atual. Outros nomes: `node scripts/gerar-massa.mjs <arquivo> <frase>`.
2. Passe o arquivo para o iPhone (AirDrop ou iCloud Drive).
3. No app: **Ajustes → Backup → Restaurar backup**, escolha o arquivo, digite `massa-de-testes` e toque em **Restaurar** e depois em **Confirmar**.

> **Atenção:** restaurar substitui tudo o que está no aparelho. Para testar com a massa, use um aparelho de teste ou faça um backup dos dados reais antes.

## Testar no computador

```
npm test
npm run build && npm run preview
npm run massa
```
