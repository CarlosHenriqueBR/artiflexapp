# ARTICUFLEX — Painel de vendas

Dashboard em tempo real para a equipe de atendimento, com notificações push no
iPhone e no Android, cadastro manual de vendas e agendamentos, e visão completa
de faturamento, custos e lucro para o administrador.

- **Next.js 15** (App Router) — roda na Vercel sem configuração extra
- **Neon Postgres** — banco de verdade, com plano gratuito
- **PWA + Web Push** — instala na tela de início e notifica como app nativo
- **Dois perfis** — atendente (só os próprios números) e administrador (tudo)

---

## Passo a passo do deploy

Leva uns 15 minutos. Faça na ordem.

### 1. Suba o código para o GitHub

Descompacte a pasta e, dentro dela:

```bash
git init
git add .
git commit -m "painel articuflex"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/articuflex.git
git push -u origin main
```

### 2. Crie o projeto na Vercel

1. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório.
2. **Não clique em Deploy ainda.** Primeiro vamos criar o banco e as variáveis.

### 3. Crie o banco Neon

**Pelo painel da Vercel (mais simples):**

1. No projeto da Vercel: aba **Storage** → **Create Database** → **Neon (Postgres)**.
2. Escolha a região mais perto do Brasil (`us-east-1` funciona bem).
3. Clique em **Connect** para ligar o banco ao projeto — a Vercel injeta a
   variável `DATABASE_URL` automaticamente.

**Pelo MCP do Neon (conversando com a IA):** o projeto já vem com `.mcp.json` e
`.cursor/mcp.json` apontando para `https://mcp.neon.tech/mcp`, e o schema pronto
em `db/schema.sql`. O passo a passo está em [`docs/MCP-NEON.md`](docs/MCP-NEON.md).

**Na mão:** crie o projeto em [console.neon.tech](https://console.neon.tech), cole
`db/schema.sql` no SQL Editor, execute, e copie a connection string **pooled**.

### 4. Gere as chaves de notificação

Na sua máquina, dentro da pasta do projeto:

```bash
npm install
npm run genkeys
```

Isso imprime `NEXT_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`. Guarde.

> Se trocar a chave privada depois, todos os celulares precisam ativar a
> notificação de novo.

### 5. Configure as variáveis na Vercel

Em **Settings → Environment Variables**, adicione (marque Production, Preview e
Development em todas):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | já vem do Neon, se você conectou pela aba Storage |
| `AUTH_SECRET` | uma string longa e aleatória (ex.: `openssl rand -base64 32`) |
| `SETUP_SECRET` | uma senha só sua, usada uma vez na instalação |
| `ADMIN_USER` | seu login, ex.: `carlos` |
| `ADMIN_PASSWORD` | sua senha de administrador |
| `ADMIN_NAME` | seu nome, ex.: `Carlos` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | do passo 4 |
| `VAPID_PRIVATE_KEY` | do passo 4 |
| `VAPID_SUBJECT` | `mailto:seu@email.com` |

### 6. Deploy e instalação do banco

1. Clique em **Deploy**.
2. Quando terminar, abra `https://seu-projeto.vercel.app/instalar`.
3. Digite o `SETUP_SECRET` e clique em **Instalar banco**.
   Isso cria as tabelas, cadastra os 6 kits do ARTICUFLEX e o seu usuário admin.
4. Vá para `/login` e entre com `ADMIN_USER` / `ADMIN_PASSWORD`.

> **Deu algum erro?** Abra `https://seu-projeto.vercel.app/api/health`. Ele diz em
> português o que falta: variável não configurada, banco fora do ar ou instalação
> pendente. Quando estiver tudo certo, responde `"pronto": true`.

### 7. Cadastre os atendentes

Em **Atendentes → Novo acesso**, crie o login e a senha de cada um e passe para
eles. Cada atendente vê apenas o próprio painel.

---

## Notificações no celular

### iPhone (obrigatório instalar)

O iOS **só entrega push web se o site estiver instalado na tela de início**.

1. Abra o site no **Safari** (não funciona pelo Chrome no iOS).
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**.
3. Abra o app pelo ícone novo.
4. Toque em **Ativar** no card de notificações. Uma notificação de teste chega
   na hora.

### Android

Funciona direto no Chrome. Toque em **Ativar** no card de notificações. Para ter
o ícone na tela, use o menu ⋮ → **Instalar app**.

### O que dispara notificação

- **Venda registrada** — vai para todos os administradores, com kit, valor,
  lucro e nome do cliente.
- **Agendamento feito** — vai para todos os administradores, com cliente,
  data e telefone.

Quer que os atendentes também recebam? Em `src/app/api/sales/route.ts`, troque
`{ role: 'admin' }` por `{}` na chamada de `notify`.

---

## Como as contas são feitas

Para cada venda:

```
lucro da venda = valor cobrado − custo do kit − frete (R$ 30)
```

No total do período (visão do administrador):

```
lucro bruto    = faturamento − custo dos produtos − frete
lucro líquido  = lucro bruto − gasto com anúncios
ROAS           = faturamento ÷ anúncios
CPA            = anúncios ÷ número de vendas
```

- **Vendas canceladas não entram em nada.** Marcar como cancelada já remove dos
  números.
- **O atendente não vê o gasto com anúncios.** O painel dele mostra o lucro
  bruto que ele gerou; anúncios são custo da operação inteira e só aparecem
  para o admin.
- **Frete é R$ 30 fixo por venda**, tratado como custo. Dá para alterar venda a
  venda pela API, ou mudar o padrão em `FRETE_FIXO` (`src/lib/db.ts`).
- **O preço pode ser ajustado** na hora do cadastro (desconto ou upsell). O
  custo vem sempre da tabela de kits, então a margem sai correta.

### Catálogo cadastrado

| Kit | Composição | Custo | Preço |
|---|---|---|---|
| 1 GOTA | 1 Gotas | R$ 13,00 | R$ 197,00 |
| 2 GOTAS | 2 Gotas | R$ 26,00 | R$ 247,00 |
| 5 GOTAS | 5 Gotas | R$ 65,00 | R$ 397,00 |
| 8 GOTAS | 8 Gotas | R$ 104,00 | R$ 597,00 |
| TRATAMENTO 10 MESES (PROMOCIONAL) | 10 Gotas | R$ 130,00 | R$ 597,00 |
| TRATAMENTO 12 MESES | 12 Gotas | R$ 156,00 | R$ 697,00 |

Os IDs dos kits são os mesmos do seu cadastro atual. Para mudar preço ou custo,
edite `src/lib/kits.ts` e rode `/instalar` de novo — os valores são atualizados
sem apagar as vendas já registradas.

---

## Como o "tempo real" funciona

A Vercel é serverless e derruba conexões longas, então o painel usa
revalidação automática: busca os dados a cada 8 segundos enquanto a tela está
aberta, e imediatamente quando você volta para o app ou reconecta à internet.
Na prática, a tela se atualiza sozinha. O alerta instantâneo — mesmo com o app
fechado — vem pelo push.

---

## Rodando na sua máquina

```bash
cp .env.example .env      # preencha os valores
npm install
npm run dev               # http://localhost:3000
```

Push notification exige HTTPS — em `localhost` o navegador libera, mas no
celular só funciona pelo domínio da Vercel.

---

## Estrutura

```
.mcp.json             MCP do Neon para Claude Code
.cursor/mcp.json      MCP do Neon para Cursor
db/schema.sql         schema + kits, para rodar via MCP ou SQL Editor
docs/MCP-NEON.md      como conectar o banco real pelo MCP
src/
  app/
    login/            entrada
    instalar/         cria o banco (uma vez)
    api/health        diagnóstico da instalação
    dashboard/        painel do atendente
    admin/            visão geral, vendas, anúncios, atendentes
    api/              rotas de dados
  components/         telas e gráficos
  lib/
    db.ts             conexão e schema do banco
    kits.ts           catálogo ARTICUFLEX
    auth.ts           login, sessão e permissões
    push.ts           envio das notificações
    format.ts         moeda, datas e fuso de São Paulo
public/
  sw.js               service worker das notificações
  manifest.json       instalação como app
```

---

## Próximo passo: integrar as BMs do Facebook

O ponto de entrada já está pronto: a tabela `ad_spend` guarda um valor por dia,
e hoje você preenche à mão em **Anúncios**. Para automatizar, basta um cron da
Vercel chamando a Marketing API da Meta e gravando na mesma tabela — nada mais
no painel precisa mudar. Quando quiser fazer isso, é só pedir.
