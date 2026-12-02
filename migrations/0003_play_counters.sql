-- Anonymous daily counters for the admin stats page (no user ids, IPs or answers).
CREATE TABLE play_counters (
  day   TEXT NOT NULL,   -- UTC YYYY-MM-DD
  kind  TEXT NOT NULL,   -- e.g. 'daily-start', 'daily-finish', 'vi-finish', 'infinite-set', 'share'
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);
