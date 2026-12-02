-- Infinite Mode: AI-written categories, AI-judged answers, and per-player history.

-- Categories written by the daily AI job (or by admins). `json` is a full Category.
-- status: 'published' (in rotation) or 'removed' (hidden by an admin).
CREATE TABLE ai_categories (
  id          TEXT PRIMARY KEY,
  era         TEXT NOT NULL,
  prompt_key  TEXT NOT NULL,
  json        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'published',
  model       TEXT,
  check_notes TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX ai_categories_status ON ai_categories(status, era);

-- Valid answers the referee accepted that weren't in a category's list (Infinite only).
-- They are merged into the category for everyone who plays it afterwards.
CREATE TABLE ai_extra_answers (
  category_id TEXT NOT NULL,
  answer_id   TEXT NOT NULL,
  name_key    TEXT NOT NULL,
  json        TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (category_id, answer_id)
);
CREATE UNIQUE INDEX ai_extra_answers_name ON ai_extra_answers(category_id, name_key);

-- Every referee verdict, so each (category, guess) is only ever sent to the AI once.
CREATE TABLE judge_cache (
  category_id TEXT NOT NULL,
  guess_key   TEXT NOT NULL,
  verdict     TEXT NOT NULL,   -- JSON
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (category_id, guess_key)
);

-- Daily counters that keep AI use inside the free tier.
CREATE TABLE ai_usage (
  day   TEXT NOT NULL,
  kind  TEXT NOT NULL,         -- 'judge', 'judge:<ip-hash>', 'generate'
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);

-- Which categories each player has been dealt in Infinite, oldest first.
CREATE TABLE infinite_seen (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  seen_at     INTEGER NOT NULL,
  PRIMARY KEY (user_id, category_id)
);

CREATE TABLE infinite_sets (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  dealt      INTEGER NOT NULL DEFAULT 0
);
