CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  ip TEXT NOT NULL,
  country TEXT,
  city TEXT,
  asn TEXT,
  org TEXT,
  path TEXT NOT NULL,
  referrer TEXT,
  ua TEXT,
  suspicious INTEGER NOT NULL DEFAULT 0,
  blocked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_visits_ts ON visits(ts);
CREATE INDEX IF NOT EXISTS idx_visits_ip_ts ON visits(ip, ts);

CREATE TABLE IF NOT EXISTS blocked_ips (
  ip TEXT PRIMARY KEY,
  reason TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_failures (
  ip TEXT NOT NULL,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_failures_ip_ts ON auth_failures(ip, ts);

CREATE TABLE IF NOT EXISTS reactions (
  path TEXT NOT NULL,
  ip TEXT NOT NULL,
  kind TEXT NOT NULL,
  ts INTEGER NOT NULL,
  PRIMARY KEY (path, ip, kind)
);
CREATE INDEX IF NOT EXISTS idx_reactions_path ON reactions(path);
