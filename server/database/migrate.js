import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

export async function migrate(db, logger = console) {
  await db.run('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const applied = new Set((await db.all('SELECT name FROM schema_migrations')).map((r) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const done = [];
  for (const f of files) {
    if (applied.has(f)) continue;
    await db.execScript(fs.readFileSync(path.join(dir, f), 'utf8'));
    await db.run('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)', [f, new Date().toISOString()]);
    logger.log?.(`[migrate] applied ${f}`);
    done.push(f);
  }
  return done;
}

// CLI: npm run migrate
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { config } = await import('../config/index.js');
  const { createDb } = await import('./db.js');
  const db = await createDb(config);
  await migrate(db);
  await db.close();
}
