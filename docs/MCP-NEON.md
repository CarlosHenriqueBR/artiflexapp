# Conectar o banco real pelo MCP do Neon

O Neon tem um servidor MCP oficial. Com ele, um assistente de IA cria o projeto,
roda o SQL e devolve a connection string por conversa — sem você abrir o console.

**Endereço do servidor remoto:**

```
https://mcp.neon.tech/mcp
```

A autenticação é por OAuth: na primeira conexão abre o login do Neon no navegador
e você autoriza. Não precisa gerar chave de API à mão.

> ⚠️ **Leia antes.** A própria Neon recomenda o MCP para desenvolvimento e teste,
> não para produção. Quem estiver conectado tem poder de criar, alterar e apagar
> coisas na sua conta Neon. Revise cada ação que o assistente pedir para executar,
> e não deixe a conexão ativa para gente que você não confia.

---

## Caminho 1 — Claude (app / claude.ai)

O Neon **ainda não está no diretório de conectores da Anthropic**, então ele entra
como conector personalizado:

1. Abra as **Configurações** do Claude → **Conectores**.
2. **Adicionar conector personalizado**.
3. Cole a URL `https://mcp.neon.tech/mcp` e salve.
4. Clique em **Conectar** — abre o login do Neon, você autoriza.
5. Abra uma **nova conversa** e confirme que o conector está ligado nela
   (o toggle fica no seletor de conectores do chat).

Feito isso, é só pedir. Um prompt que resolve tudo de uma vez:

```
Use o MCP do Neon:
1. Crie um projeto chamado "articuflex" na região us-east-1.
2. Rode neste SQL o conteúdo do arquivo db/schema.sql (vou colar abaixo).
3. Me devolva a connection string pooled para eu colar como DATABASE_URL na Vercel.
```

E cole o conteúdo de `db/schema.sql` logo em seguida.

## Caminho 2 — Claude Code (já vem configurado neste projeto)

O arquivo `.mcp.json` na raiz já aponta para o servidor do Neon:

```json
{
  "mcpServers": {
    "neon": { "type": "http", "url": "https://mcp.neon.tech/mcp" }
  }
}
```

Abra a pasta do projeto no Claude Code, aceite o servidor quando ele perguntar e
autorize o OAuth. Depois:

```
/mcp                          # confere que "neon" está conectado
```

E então: *"crie o projeto articuflex no Neon e rode db/schema.sql nele"*.

Se a versão do seu cliente não aceitar servidor HTTP remoto, use a variante com
ponte local:

```json
{
  "mcpServers": {
    "neon": {
      "command": "npx",
      "args": ["-y", "mcp-remote@latest", "https://mcp.neon.tech/mcp"]
    }
  }
}
```

## Caminho 3 — Cursor / Windsurf / VS Code

`.cursor/mcp.json` já está no projeto com a variante `mcp-remote`. Abra a pasta,
vá em Settings → MCP e conecte.

## Caminho 4 — configuração automática

Na pasta do projeto:

```bash
npx neon@latest init
```

Esse comando faz o OAuth, gera a chave de API e configura os clientes MCP
suportados sozinho.

---

## Com chave de API em vez de OAuth

Se preferir chave fixa (útil em CI), pegue em **console.neon.tech → Settings →
API Keys** e use:

```json
{
  "mcpServers": {
    "neon": {
      "command": "npx",
      "args": ["-y", "@neondatabase/mcp-server-neon", "start", "SUA_CHAVE_AQUI"]
    }
  }
}
```

Nunca comite essa chave no Git.

---

## O que o MCP do Neon sabe fazer

- **Projetos** — criar, listar e gerenciar projetos e organizações
- **Branches** — criar branch do banco e voltar ao estado do pai
- **Schema** — inspecionar tabelas e aplicar mudanças de schema com segurança,
  usando branch temporária
- **SQL** — executar consultas e inspecionar a estrutura do banco
- **Data API / Better Auth** — habilitar acesso HTTP e autenticação gerenciada
- **Observabilidade** — consultar logs
- **Documentação** — buscar na doc da Neon de dentro do assistente

## Se você usa IP Allow no Neon

Libere os IPs fixos do servidor MCP: `34.192.103.46` e `23.22.233.166`.

---

## Sem MCP, do jeito manual (2 minutos)

1. [console.neon.tech](https://console.neon.tech) → **New Project** → nome
   `articuflex`, região `us-east-1`.
2. Abra o **SQL Editor**, cole o conteúdo de `db/schema.sql` e execute.
3. **Connection Details** → copie a string **Pooled connection**.
4. Cole como `DATABASE_URL` nas variáveis da Vercel.
5. Abra `https://seu-projeto.vercel.app/instalar` e rode a instalação — ela cria
   o usuário administrador.

## Conferindo se deu certo

Depois do deploy, abra:

```
https://seu-projeto.vercel.app/api/health
```

A resposta diz em português exatamente o que falta: variável não configurada,
banco não conectado, ou instalação pendente. Quando estiver tudo certo, aparece
`"pronto": true`.
