CREATE TABLE cms_state (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  revision INTEGER NOT NULL,
  saved_at TEXT,
  draft TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE cms_publications (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL,
  label TEXT NOT NULL,
  data TEXT NOT NULL
);
