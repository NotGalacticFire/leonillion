/**
 * Test-only stand-in for Cloudflare D1 (which is SQLite) on Node's built-in `node:sqlite`, with the
 * repo's real migrations applied. Lets unit tests call the real Worker `fetch` handler in-process
 * without wrangler/workerd. Covers the D1 surface the Worker uses: prepare/bind/first/all/run/batch.
 * `batch` runs inside one transaction, like D1. Production storage stays Cloudflare D1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type Row = Record<string, unknown>;

function plain(row: unknown): Row {
  return { ...(row as Row) };
}

class Statement {
  constructor(
    private db: DatabaseSync,
    private sql: string,
    private params: unknown[] = []
  ) {}

  bind(...params: unknown[]): Statement {
    return new Statement(this.db, this.sql, params);
  }

  private returnsRows(): boolean {
    return /^\s*(select|with|pragma)\b/i.test(this.sql) || /\breturning\b/i.test(this.sql);
  }

  execSync() {
    const stmt = this.db.prepare(this.sql);
    const params = this.params as never[];
    if (this.returnsRows()) {
      return { success: true, results: stmt.all(...params).map(plain), meta: { changes: 0 } };
    }
    const r = stmt.run(...params);
    return { success: true, results: [] as Row[], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }

  async first<T = Row>(column?: string): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...(this.params as never[]));
    if (!row) return null;
    return (column ? (row as Row)[column] : plain(row)) as T;
  }

  async all<T = Row>() {
    return this.execSync() as unknown as { success: boolean; results: T[]; meta: { changes: number } };
  }

  async run() {
    return this.execSync();
  }
}

export class SqliteD1 {
  readonly db: DatabaseSync;

  constructor(file: string) {
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
  }

  prepare(sql: string): Statement {
    return new Statement(this.db, sql);
  }

  async batch(statements: Statement[]) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map((s) => s.execSync());
      this.db.exec('COMMIT');
      return results;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  async exec(sql: string) {
    this.db.exec(sql);
    return { count: 1, duration: 0 };
  }

  /** Applies migrations/*.sql once (tracked in a table, like `wrangler d1 migrations apply`). */
  migrate(migrationsDir: string): void {
    this.db.exec('CREATE TABLE IF NOT EXISTS d1_migrations (name TEXT PRIMARY KEY)');
    const applied = new Set(
      (this.db.prepare('SELECT name FROM d1_migrations').all() as { name: string }[]).map((r) => r.name)
    );
    for (const name of fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
      if (applied.has(name)) continue;
      this.db.exec('BEGIN');
      this.db.exec(fs.readFileSync(path.join(migrationsDir, name), 'utf8'));
      this.db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').run(name);
      this.db.exec('COMMIT');
    }
  }

  close(): void {
    this.db.close();
  }
}
