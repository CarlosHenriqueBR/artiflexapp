import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  // Em build time a Vercel pode não ter a env ainda; só avisamos.
  console.warn('[db] DATABASE_URL não definida');
}

export const sql = neon(process.env.DATABASE_URL || 'postgresql://localhost/placeholder');

/** Frete fixo cobrado em toda venda (custo da operação). */
export const FRETE_FIXO = 30;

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
