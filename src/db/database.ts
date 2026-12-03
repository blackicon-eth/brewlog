import * as SQLite from "expo-sqlite";
import type { Db } from "./types";
import { migrate } from "./migrate";

let dbPromise: Promise<Db> | null = null;

async function open(): Promise<Db> {
  const sqlite = await SQLite.openDatabaseAsync("brewlog.db");
  await sqlite.execAsync("PRAGMA foreign_keys = ON;");
  const db = sqlite as unknown as Db; // SQLiteDatabase implements the Db subset we use.
  await migrate(db);
  return db;
}

export function getDb(): Promise<Db> {
  if (!dbPromise) dbPromise = open();
  return dbPromise;
}
