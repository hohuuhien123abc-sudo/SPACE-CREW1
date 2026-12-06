import fs from 'node:fs';
import path from 'node:path';

// Minimal async adapter. SQL uses "?" placeholders for both engines.
export async function createDb(config) {
  return config.databaseUrl ? createPg(config.databaseUrl) : createSqlite(config.sqlitePath);
}

async function createSqlite(file) {
  const { DatabaseSync } = await import('node:sqlite');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = (r) => (r ? { ...r } : null);
  return {
    dialect: 'sqlite',
    async run(sql, params = []) { return { changes: Number(db.prepare(sql).run(...params).changes) }; },
    async get(sql, params = []) { return row(db.prepare(sql).get(...params)); },
    async all(sql, params = []) { return db.prepare(sql).all(...params).map(row); },
    async execScript(sql) {
      db.exec('BEGIN');
      try { db.exec(sql); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    async close() { db.close(); },
  };
}

async function createPg(url) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url });
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
  return {
    dialect: 'postgres',
    async run(sql, params = []) { const r = await pool.query(conv(sql), params); return { changes: r.rowCount }; },
    async get(sql, params = []) { const r = await pool.query(conv(sql), params); return r.rows[0] ?? null; },
    async all(sql, params = []) { return (await pool.query(conv(sql), params)).rows; },
    async execScript(sql) { await pool.query(`BEGIN; ${sql}; COMMIT;`); },
    async close() { await pool.end(); },
  };
}
