import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuid } from 'uuid';

const dbPath = path.join(__dirname, '..', 'buzzinga.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    orderNum INTEGER NOT NULL,
    gameId TEXT NOT NULL,
    FOREIGN KEY (gameId) REFERENCES games(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS clues (
    id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    value INTEGER NOT NULL,
    orderNum INTEGER NOT NULL,
    isDailyDouble INTEGER DEFAULT 0,
    mediaType TEXT,
    mediaUrl TEXT,
    categoryId TEXT NOT NULL,
    FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS final_jeopardy (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    mediaType TEXT,
    mediaUrl TEXT,
    gameId TEXT NOT NULL UNIQUE,
    FOREIGN KEY (gameId) REFERENCES games(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS game_sessions (
    id TEXT PRIMARY KEY,
    pin TEXT NOT NULL UNIQUE,
    gameId TEXT NOT NULL,
    status TEXT DEFAULT 'lobby',
    teamMode INTEGER DEFAULT 0,
    createdAt TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (gameId) REFERENCES games(id)
  );

  CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    sessionId TEXT NOT NULL,
    teamId TEXT,
    FOREIGN KEY (sessionId) REFERENCES game_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (teamId) REFERENCES teams(id)
  );

  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    sessionId TEXT NOT NULL,
    FOREIGN KEY (sessionId) REFERENCES game_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS game_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    data TEXT NOT NULL,
    createdAt TEXT DEFAULT (datetime('now')),
    updatedAt TEXT DEFAULT (datetime('now'))
  );
`);

export { db, uuid };
export default db;
