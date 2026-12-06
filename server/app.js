import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { RateLimiter } from './utils/RateLimiter.js';

const STATUS = { INVALID_USERNAME: 400, INVALID_PASSWORD: 400, INVALID_CREDENTIALS: 401, USERNAME_TAKEN: 409, NOT_FOUND: 404, SELF: 400, ALREADY_FRIENDS: 409, ALREADY_REQUESTED: 409, NO_REQUEST: 404, OUTFIT_LOCKED: 403 };

export function createApp({ auth, progress, friends, isOnline = () => false, config }) {
  const app = express();
  const limiter = new RateLimiter();
  app.disable('x-powered-by');
  // Render and other reverse proxies forward the original client address.
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10kb' }));
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
    next();
  });
  const send = (res, r) => (r.ok ? res.json(r) : res.status(STATUS[r.error] ?? 400).json(r));
  const authLimit = (req, res, next) => (limiter.allow(`auth:${req.ip}`, { rate: 0.2, burst: 10 }) ? next() : res.status(429).json({ ok: false, error: 'RATE_LIMITED' }));
  const wrap = (fn) => (req, res, next) => fn(req, res, next).catch((e) => { console.error(e); res.status(500).json({ ok: false, error: 'SERVER_ERROR' }); });
  const requireAuth = wrap(async (req, res, next) => {
    const token = (req.get('authorization') ?? '').replace(/^Bearer /, '');
    const user = await auth.verifyToken(token);
    if (!user) return res.status(401).json({ ok: false, error: 'UNAUTHORIZED' });
    req.user = user; req.token = token; next();
  });
  const guard = requireAuth;

  app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
  app.post('/api/auth/register', authLimit, wrap(async (req, res) => send(res, await auth.register(req.body))));
  app.post('/api/auth/login', authLimit, wrap(async (req, res) => send(res, await auth.login(req.body))));
  app.post('/api/auth/logout', guard, wrap(async (req, res) => send(res, await auth.logout(req.token))));
  app.get('/api/me', guard, wrap(async (req, res) => res.json({ ok: true, profile: await auth.getProfile(req.user.id) })));
  app.patch('/api/me', guard, wrap(async (req, res) => send(res, await auth.updateProfile(req.user.id, req.body ?? {}))));
  app.get('/api/me/history', guard, wrap(async (req, res) => res.json({ ok: true, history: await progress.getHistory(req.user.id) })));
  app.get('/api/me/story', guard, wrap(async (req, res) => res.json({ ok: true, completed: await progress.getStory(req.user.id) })));

  app.get('/api/me/achievements', guard, wrap(async (req, res) => res.json({ ok: true, achievements: await progress.listAchievements(req.user.id) })));
  app.get('/api/friends', guard, wrap(async (req, res) => {
    const l = await friends.list(req.user.id);
    res.json({ ok: true, ...l, friends: l.friends.map((f) => ({ ...f, online: isOnline(f.id) })) });
  }));
  app.post('/api/friends/request', guard, wrap(async (req, res) => send(res, await friends.request(req.user.id, req.body?.username))));
  app.post('/api/friends/accept', guard, wrap(async (req, res) => send(res, await friends.accept(req.user.id, String(req.body?.userId ?? '')))));
  app.delete('/api/friends/:userId', guard, wrap(async (req, res) => send(res, await friends.remove(req.user.id, req.params.userId))));

  const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, {
      index: false,
      etag: true,
      maxAge: config?.nodeEnv === 'production' ? '1h' : 0,
    }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
      res.sendFile(path.join(dist, 'index.html'), (err) => err && next(err));
    });
  }
  return app;
}
