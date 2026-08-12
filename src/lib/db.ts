import { neon } from '@neondatabase/serverless';

/** Frete fixo cobrado em toda venda (custo da operação). */
export const FRETE_FIXO = 30;

type Linhas = Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any

type ClienteSQL = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (strings: TemplateStringsArray, ...valores: any[]): Promise<Linhas>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query(texto: string, params?: any[]): Promise<Linhas>;
};

// A conexão é criada só no primeiro uso real. Isso é essencial:
// durante o `next build` a Vercel importa todas as rotas, e nesse
// momento a DATABASE_URL ainda não está disponível. Abrir a conexão
// no topo do arquivo quebrava o build.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let conexao: any = null;

function cliente() {
  if (conexao) return conexao;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL não configurada. Adicione a connection string do Neon nas ' +
        'variáveis de ambiente da Vercel (Settings → Environment Variables) e faça um novo deploy.',
    );
  }
  conexao = neon(url);
  return conexao;
}

export const sql: ClienteSQL = Object.assign(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (strings: TemplateStringsArray, ...valores: any[]) => cliente()(strings, ...valores),
  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    query: (texto: string, params?: any[]) => cliente().query(texto, params),
  },
) as ClienteSQL;

export const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'atendente',
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS kits (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    units    INTEGER NOT NULL,
    cost     NUMERIC(10,2) NOT NULL,
    price    NUMERIC(10,2) NOT NULL,
    active   BOOLEAN NOT NULL DEFAULT TRUE,
    sort     INTEGER NOT NULL DEFAULT 0
  )`,

  `CREATE TABLE IF NOT EXISTS sales (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kit_id         TEXT NOT NULL REFERENCES kits(id),
    customer_name  TEXT NOT NULL,
    phone          TEXT,
    city           TEXT,
    state          TEXT,
    payment_method TEXT NOT NULL DEFAULT 'pix',
    status         TEXT NOT NULL DEFAULT 'confirmada',
    price          NUMERIC(10,2) NOT NULL,
    cost           NUMERIC(10,2) NOT NULL,
    shipping       NUMERIC(10,2) NOT NULL DEFAULT 30,
    notes          TEXT,
    sale_date      DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'America/Sao_Paulo')::date,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS appointments (
    id            SERIAL PRIMARY KEY,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    phone         TEXT,
    scheduled_at  TIMESTAMPTZ NOT NULL,
    notes         TEXT,
    status        TEXT NOT NULL DEFAULT 'agendado',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS ad_spend (
    id         SERIAL PRIMARY KEY,
    spend_date DATE NOT NULL UNIQUE,
    amount     NUMERIC(10,2) NOT NULL,
    source     TEXT NOT NULL DEFAULT 'facebook',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint   TEXT NOT NULL UNIQUE,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS events (
    id         SERIAL PRIMARY KEY,
    kind       TEXT NOT NULL,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    user_id    INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date)`,
  `CREATE INDEX IF NOT EXISTS idx_sales_user ON sales(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_appt_user ON appointments(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at DESC)`,
];
