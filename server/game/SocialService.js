import crypto from 'node:crypto';
import { ACHIEVEMENTS } from '../../shared/achievements.js';

export class AchievementService {
  constructor(db, { now = Date.now } = {}) { this.db = db; this.now = now; }
  async list(userId) { return (await this.db.all('SELECT achievement_id AS id, unlocked_at AS unlockedAt FROM achievements WHERE user_id=? ORDER BY unlocked_at', [userId])); }
  // Returns the ids that were newly unlocked by this event.
  async check(userId, { questId, level, sectors } = {}) {
    const out = [];
    for (const a of Object.values(ACHIEVEMENTS)) {
      if (!((a.quest && a.quest === questId) || (a.level && level >= a.level) || (a.sectors && sectors >= a.sectors))) continue;
      const r = await this.db.run('INSERT INTO achievements (user_id, achievement_id, unlocked_at) VALUES (?,?,?) ON CONFLICT (user_id, achievement_id) DO NOTHING',
        [userId, a.id, new Date(this.now()).toISOString()]);
      if (r.changes > 0) out.push(a.id);
    }
    return out;
  }
}

export class FriendService {
  constructor(db, { now = Date.now } = {}) { this.db = db; this.now = now; }
  iso() { return new Date(this.now()).toISOString(); }
  row(a, b) { return this.db.get('SELECT status FROM friendships WHERE requester_id=? AND addressee_id=?', [a, b]); }
  async areFriends(a, b) { return (await this.row(a, b))?.status === 'accepted' || (await this.row(b, a))?.status === 'accepted'; }

  async request(userId, username) {
    if (typeof username !== 'string') return { ok: false, error: 'NOT_FOUND' };
    const t = await this.db.get('SELECT id, username FROM users WHERE username_lower = ?', [username.toLowerCase()]);
    if (!t) return { ok: false, error: 'NOT_FOUND' };
    if (t.id === userId) return { ok: false, error: 'SELF' };
    if (await this.areFriends(userId, t.id)) return { ok: false, error: 'ALREADY_FRIENDS' };
    if (await this.row(userId, t.id)) return { ok: false, error: 'ALREADY_REQUESTED' };
    if (await this.row(t.id, userId)) { await this.accept(userId, t.id); return { ok: true, status: 'accepted', user: t }; } // they asked first
    await this.db.run('INSERT INTO friendships (requester_id, addressee_id, status, created_at) VALUES (?,?,?,?)', [userId, t.id, 'pending', this.iso()]);
    return { ok: true, status: 'pending', user: t };
  }
  async accept(userId, requesterId) {
    const r = await this.db.run("UPDATE friendships SET status='accepted' WHERE requester_id=? AND addressee_id=? AND status='pending'", [requesterId, userId]);
    return r.changes ? { ok: true } : { ok: false, error: 'NO_REQUEST' };
  }
  // Decline a request, cancel your own request, or unfriend.
  async remove(userId, otherId) {
    const r = await this.db.run('DELETE FROM friendships WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)', [userId, otherId, otherId, userId]);
    return r.changes ? { ok: true } : { ok: false, error: 'NOT_FOUND' };
  }
  async list(userId) {
    const q = (where, col) => this.db.all(`SELECT u.id AS id, u.username AS username, p.level AS level FROM friendships f JOIN users u ON u.id = f.${col} JOIN profiles p ON p.user_id = u.id WHERE ${where} ORDER BY u.username_lower`, [userId]);
    const [a, b, incoming, outgoing] = await Promise.all([
      q("f.requester_id=? AND f.status='accepted'", 'addressee_id'), q("f.addressee_id=? AND f.status='accepted'", 'requester_id'),
      q("f.addressee_id=? AND f.status='pending'", 'requester_id'), q("f.requester_id=? AND f.status='pending'", 'addressee_id')]);
    return { friends: [...a, ...b].sort((x, y) => x.username.localeCompare(y.username)), incoming, outgoing };
  }
}
