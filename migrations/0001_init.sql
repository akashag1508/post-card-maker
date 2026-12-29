CREATE TABLE leads (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  city TEXT,
  country TEXT,
  contact_ok INTEGER NOT NULL DEFAULT 0,
  notice_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE TABLE feedback (
  id TEXT PRIMARY KEY,
  useful INTEGER NOT NULL,
  comment TEXT,
  created_at TEXT NOT NULL
);
