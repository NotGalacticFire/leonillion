-- Anonymous answer rarity: how often each category is played and each answer is given.
CREATE TABLE category_stats (
  category_id TEXT PRIMARY KEY,
  plays       INTEGER NOT NULL DEFAULT 0,   -- rounds played (any outcome)
  correct     INTEGER NOT NULL DEFAULT 0    -- rounds with a valid answer
);

CREATE TABLE answer_stats (
  category_id TEXT NOT NULL,
  answer_id   TEXT NOT NULL,
  count       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (category_id, answer_id)
);
