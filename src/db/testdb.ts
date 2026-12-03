import Database from "better-sqlite3";
import type { Db, SqlParams } from "./types";
import { migrate } from "./migrate";

// Wraps a synchronous better-sqlite3 connection behind the async Db interface.
export function wrapSqlite(sqlite: Database.Database): Db {
  const args = (p?: SqlParams) => (p ? [...p] : []);
  return {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, params) {
      const info = sqlite.prepare(sql).run(...args(params));
      return { lastInsertRowId: Number(info.lastInsertRowid), changes: info.changes };
    },
    async getAllAsync<T>(sql: string, params?: SqlParams) {
      return sqlite.prepare(sql).all(...args(params)) as T[];
    },
    async getFirstAsync<T>(sql: string, params?: SqlParams) {
      return (sqlite.prepare(sql).get(...args(params)) as T) ?? null;
    },
  };
}

// A fresh in-memory ledger, opened the way the app opens its own: foreign keys on, then
// migrate() to the current schema.
export async function makeTestDb(): Promise<Db> {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  const db = wrapSqlite(sqlite);
  await migrate(db);
  return db;
}
