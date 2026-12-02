-- Leonillion accounts, sessions, purchases and synced stats.
-- Apply locally:  npm run db:migrate:local
-- Apply to prod:  happens automatically in the GitHub deploy workflow.

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name        TEXT,
  google_sub  TEXT UNIQUE,
  created_at  INTEGER NOT NULL
);

-- Only a SHA-256 hash of each session token is stored, never the token itself.
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- One-time email sign-in links (hashed), valid for 15 minutes.
CREATE TABLE login_tokens (
  token_hash  TEXT PRIMARY KEY,
  email       TEXT NOT NULL COLLATE NOCASE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  used_at     INTEGER
);
CREATE INDEX login_tokens_email ON login_tokens(email, created_at);

-- One row per paid Stripe Checkout Session. id = Stripe session id, so the
-- webhook and the success-page confirmation can both insert without duplicates.
CREATE TABLE purchases (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product     TEXT NOT NULL,
  amount      INTEGER NOT NULL,
  currency    TEXT NOT NULL,
  payment_intent TEXT,
  created_at  INTEGER NOT NULL,
  refunded_at INTEGER
);
CREATE INDEX purchases_user ON purchases(user_id, product);
CREATE INDEX purchases_pi ON purchases(payment_intent);

CREATE TABLE user_stats (
  user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_json    TEXT NOT NULL,
  infinite_json TEXT NOT NULL,
  updated_at    INTEGER NOT NULL
);
