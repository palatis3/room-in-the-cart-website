CREATE TABLE IF NOT EXISTS pack_counts (
  day TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('en-US', 'es-MX')),
  ready INTEGER NOT NULL DEFAULT 0 CHECK (ready >= 0),
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed >= 0),
  PRIMARY KEY (day, locale)
) WITHOUT ROWID;
