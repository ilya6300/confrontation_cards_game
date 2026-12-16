import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance: Database.Database | null = null;

export function getDbPath(): string {
  const configured = process.env.DB_PATH?.trim();
  if (configured) {
    return path.resolve(process.cwd(), configured);
  }
  return path.resolve(process.cwd(), 'data', 'game.db');
}

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nickname TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      avatar_id TEXT NOT NULL DEFAULT 'balaclava_soldier',
      frame_id TEXT NOT NULL DEFAULT 'steel',
      google_sub TEXT,
      email TEXT,
      is_guest INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_economy (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      credits INTEGER NOT NULL DEFAULT 500,
      amethysts INTEGER NOT NULL DEFAULT 0,
      state_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_decks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      side TEXT NOT NULL,
      card_ids_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, side)
    );

    CREATE TABLE IF NOT EXISTS user_campaign (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      progress_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS match_history (
      id TEXT PRIMARY KEY,
      format TEXT NOT NULL,
      mode TEXT NOT NULL,
      p1_user_id TEXT NOT NULL,
      p2_user_id TEXT NOT NULL,
      winner_user_id TEXT,
      rounds_count INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
    CREATE INDEX IF NOT EXISTS idx_match_history_created ON match_history(created_at DESC);
  `);

  // Safe migration for existing SQLite databases created before Google OAuth / guest flags
  const columns = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const colNames = new Set(columns.map((c) => c.name));
  if (!colNames.has('google_sub')) {
    db.exec('ALTER TABLE users ADD COLUMN google_sub TEXT');
  }
  if (!colNames.has('email')) {
    db.exec('ALTER TABLE users ADD COLUMN email TEXT');
  }
  if (!colNames.has('is_guest')) {
    db.exec('ALTER TABLE users ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0');
  }
  db.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL'
  );

  dbInstance = db;
  return db;
}
