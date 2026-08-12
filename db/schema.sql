-- ============================================================
-- ARTICUFLEX — schema completo + catálogo de kits
-- Pode ser executado quantas vezes quiser (é idempotente).
--
-- Use isto quando quiser criar o banco pelo MCP do Neon
-- ("rode o arquivo db/schema.sql no projeto articuflex") ou
-- colando direto no SQL Editor do console.neon.tech.
--
-- Depois de rodar, abra /instalar no site para criar o usuário
-- administrador (a senha precisa ser gerada com hash bcrypt).
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'atendente',
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kits (
  id     TEXT PRIMARY KEY,
  name   TEXT NOT NULL,
  units  INTEGER NOT NULL,
  cost   NUMERIC(10,2) NOT NULL,
  price  NUMERIC(10,2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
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
);

CREATE TABLE IF NOT EXISTS appointments (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone         TEXT,
  scheduled_at  TIMESTAMPTZ NOT NULL,
  notes         TEXT,
  status        TEXT NOT NULL DEFAULT 'agendado',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_spend (
  id         SERIAL PRIMARY KEY,
  spend_date DATE NOT NULL UNIQUE,
  amount     NUMERIC(10,2) NOT NULL,
  source     TEXT NOT NULL DEFAULT 'facebook',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id         SERIAL PRIMARY KEY,
  kind       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  user_id    INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_date    ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_user    ON sales(user_id);
CREATE INDEX IF NOT EXISTS idx_appt_user     ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at DESC);

-- ── Catálogo ARTICUFLEX (variação Gotas, custo unitário R$ 13,00) ──
INSERT INTO kits (id, name, units, cost, price, sort) VALUES
  ('a68a9d54', '1 GOTA',                              1,  13.00, 197.00, 1),
  ('b00950a9', '2 GOTAS',                             2,  26.00, 247.00, 2),
  ('8cecccd9', '5 GOTAS',                             5,  65.00, 397.00, 3),
  ('2490b424', '8 GOTAS',                             8, 104.00, 597.00, 4),
  ('d690237e', 'TRATAMENTO 10 MESES (PROMOCIONAL)',  10, 130.00, 597.00, 5),
  ('932dbeed', 'TRATAMENTO 12 MESES',                12, 156.00, 697.00, 6)
ON CONFLICT (id) DO UPDATE
  SET name  = EXCLUDED.name,
      units = EXCLUDED.units,
      cost  = EXCLUDED.cost,
      price = EXCLUDED.price,
      sort  = EXCLUDED.sort;
