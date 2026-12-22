/**
 * Schritt n hebt das Schema von n auf n + 1. Nur anhängen, nie ändern. Ein Schritt darf nur ergänzen (Tabellen, Spalten mit Vorgabe, Verzeichnisse),
 * damit die vorige Fassung des Dienstes nach einem Zurückrollen weiterarbeitet. Wird später etwas entfernt, steigt zugleich `min_reader` auf die
 * niedrigste Schemafassung, die ein Dienst kennen muss.
 */
export const MIGRATIONS: string[] = [
  `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
   INSERT INTO meta VALUES ('min_reader', '1');
   CREATE TABLE accounts (
     id INTEGER PRIMARY KEY AUTOINCREMENT, public_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, pw_hash TEXT NOT NULL, recovery_hash TEXT NOT NULL,
     created_at INTEGER NOT NULL, pw_changed_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, save_rev INTEGER NOT NULL DEFAULT 0) STRICT;
   CREATE TABLE sessions (
     id INTEGER PRIMARY KEY AUTOINCREMENT, public_id TEXT NOT NULL UNIQUE, token_hash TEXT NOT NULL UNIQUE, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, device TEXT NOT NULL,
     created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, expires_at INTEGER NOT NULL) STRICT;
   CREATE INDEX sessions_account ON sessions(account_id);
   CREATE TABLE saves (
     account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, rev INTEGER NOT NULL, envelope BLOB NOT NULL, bytes INTEGER NOT NULL, format INTEGER NOT NULL, source TEXT NOT NULL, device TEXT,
     brief TEXT NOT NULL, issues TEXT NOT NULL DEFAULT '[]', saved_at INTEGER NOT NULL, keep_until INTEGER NOT NULL DEFAULT 0, keep_for TEXT NOT NULL DEFAULT '', PRIMARY KEY (account_id, rev)) STRICT;
   CREATE TABLE runs (
     id TEXT PRIMARY KEY, region TEXT NOT NULL, difficulty TEXT NOT NULL, seed INTEGER NOT NULL, party INTEGER NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER, outcome TEXT) STRICT;
   CREATE TABLE run_results (
     run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, character_id TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'open',
     payload TEXT, summary TEXT, rev INTEGER, seen INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (run_id, account_id)) STRICT;
   CREATE INDEX run_results_account ON run_results(account_id, state, seen);
   CREATE TABLE rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, until INTEGER NOT NULL) STRICT;`,
];
