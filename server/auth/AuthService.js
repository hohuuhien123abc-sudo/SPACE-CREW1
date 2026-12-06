import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { CHARACTERS } from '../../shared/characters.js';
import { OUTFITS } from '../../shared/achievements.js';

const scrypt = promisify(crypto.scrypt);
const N = 16384, R = 8, P = 1, KEYLEN = 64;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
async function verifyPassword(password, stored) {
  const [alg, n, r, p, saltB64, hashB64] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, { N: +n, r: +r, p: +p });
  return crypto.timingSafeEqual(actual, expected);
}

export class AuthService {
  constructor(db, { sessionTtlDays = 30, now = Date.now } = {}) {
    this.db = db; this.ttlMs = sessionTtlDays * 86_400_000; this.now = now;
    this.dummyHash = null;
  }
  iso(ms = this.now()) { return new Date(ms).toISOString(); }

  async register({ username, password } = {}) {
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) return { ok: false, error: 'INVALID_USERNAME' };
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) return { ok: false, error: 'INVALID_PASSWORD' };
    const lower = username.toLowerCase();
    if (await this.db.get('SELECT id FROM users WHERE username_lower = ?', [lower])) return { ok: false, error: 'USERNAME_TAKEN' };
    const id = crypto.randomUUID();
    const ts = this.iso();
    try {
      await this.db.run('INSERT INTO users (id, username, username_lower, password_hash, created_at, last_login_at) VALUES (?,?,?,?,?,?)',
        [id, username, lower, await hashPassword(password), ts, ts]);
    } catch { return { ok: false, error: 'USERNAME_TAKEN' }; } // lost a race on the UNIQUE index
    await this.db.run('INSERT INTO profiles (user_id, display_name, updated_at) VALUES (?,?,?)', [id, username, ts]);
    return { ok: true, token: await this.createSession(id), user: { id, username } };
  }

  async login({ username, password } = {}) {
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > 72) return { ok: false, error: 'INVALID_CREDENTIALS' };
    const u = await this.db.get('SELECT id, username, password_hash FROM users WHERE username_lower = ?', [username.toLowerCase()]);
    if (!u) {
      this.dummyHash ??= await hashPassword('dummy-password'); // equalise timing for unknown users
      await verifyPassword(password, this.dummyHash);
      return { ok: false, error: 'INVALID_CREDENTIALS' };
    }
    if (!(await verifyPassword(password, u.password_hash))) return { ok: false, error: 'INVALID_CREDENTIALS' };
    await this.db.run('UPDATE users SET last_login_at = ? WHERE id = ?', [this.iso(), u.id]);
    return { ok: true, token: await this.createSession(u.id), user: { id: u.id, username: u.username } };
  }

  async createSession(userId) {
    const token = crypto.randomBytes(32).toString('base64url');
    await this.db.run('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)',
      [sha256(token), userId, this.iso(), this.iso(this.now() + this.ttlMs)]);
    return token;
  }

  async verifyToken(token) {
    if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
    const row = await this.db.get(
      'SELECT u.id AS id, u.username AS username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?',
      [sha256(token), this.iso()]);
    return row;
  }

  async logout(token) {
    if (typeof token === 'string') await this.db.run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);
    return { ok: true };
  }

  async getProfile(userId) {
    return this.db.get(
      `SELECT u.id AS id, u.username AS username, p.display_name AS displayName, p.level AS level, p.exp AS exp,
              p.avatar AS avatar, p.selected_character AS selectedCharacter, p.outfit AS outfit
       FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ?`, [userId]);
  }

  async updateProfile(userId, { avatar, selectedCharacter, outfit } = {}) {
    const cur = await this.getProfile(userId);
    if (!cur) return { ok: false, error: 'NOT_FOUND' };
    if (avatar !== undefined && !CHARACTERS[avatar]) return { ok: false, error: 'INVALID_AVATAR' };
    if (selectedCharacter !== undefined && !CHARACTERS[selectedCharacter]) return { ok: false, error: 'INVALID_CHARACTER' };
    if (outfit !== undefined && !OUTFITS[outfit]) return { ok: false, error: 'INVALID_OUTFIT' };
    if (outfit !== undefined && OUTFITS[outfit].level > cur.level) return { ok: false, error: 'OUTFIT_LOCKED' };
    await this.db.run('UPDATE profiles SET avatar=?, selected_character=?, outfit=?, updated_at=? WHERE user_id=?',
      [avatar ?? cur.avatar, selectedCharacter ?? cur.selectedCharacter, outfit ?? cur.outfit, this.iso(), userId]);
    return { ok: true, profile: await this.getProfile(userId) };
  }
}
