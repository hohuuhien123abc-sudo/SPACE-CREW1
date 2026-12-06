try { process.loadEnvFile(); } catch { /* no .env file: use environment defaults */ }
const env = process.env;

const configuredOrigins = (env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);

export const config = {
  port: Number(env.PORT) || 3000,
  nodeEnv: env.NODE_ENV || 'development',
  databaseUrl: env.DATABASE_URL || '',
  sqlitePath: env.SQLITE_PATH || './data/spacecrew.sqlite',
  // Same-origin Render deployments do not need a hard-coded localhost origin.
  // Set CORS_ORIGIN to a comma-separated allow-list when using a separate client.
  corsOrigin: configuredOrigins.length ? configuredOrigins : true,
  sessionTtlDays: Number(env.SESSION_TTL_DAYS) || 30,
};
