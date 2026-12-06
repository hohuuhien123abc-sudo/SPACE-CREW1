import crypto from 'node:crypto';
import { levelForExp } from '../../shared/progression.js';

export class ProgressService {
  constructor(db, { now = Date.now, achievements = null } = {}) { this.db = db; this.now = now; this.achievements = achievements; }
  checkAchievements(userId, ctx) { return this.achievements ? this.achievements.check(userId, ctx) : []; }
  listAchievements(userId) { return this.achievements ? this.achievements.list(userId) : []; }
  iso() { return new Date(this.now()).toISOString(); }

  async getStory(userId, mode = 'story') {
    const r = await this.db.get('SELECT completed_quests AS c FROM story_progress WHERE user_id=? AND mode=?', [userId, mode]);
    if (!r) return [];
    try { const a = JSON.parse(r.c); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  async saveStory(userId, completed, mode = 'story') {
    await this.db.run(
      `INSERT INTO story_progress (user_id, mode, completed_quests, updated_at) VALUES (?,?,?,?)
       ON CONFLICT (user_id, mode) DO UPDATE SET completed_quests = excluded.completed_quests, updated_at = excluded.updated_at`,
      [userId, mode, JSON.stringify([...new Set(completed)]), this.iso()]);
  }
  async recordQuest(userId, questId, roomCode, expAwarded) {
    await this.db.run('INSERT INTO quest_history (id, user_id, quest_id, room_code, exp_awarded, completed_at) VALUES (?,?,?,?,?,?)',
      [crypto.randomUUID(), userId, questId, roomCode, expAwarded, this.iso()]);
  }
  async getHistory(userId, limit = 50) {
    return this.db.all('SELECT quest_id AS questId, room_code AS roomCode, exp_awarded AS exp, completed_at AS completedAt FROM quest_history WHERE user_id=? ORDER BY completed_at DESC LIMIT ?', [userId, limit]);
  }
  async addExp(userId, amount) {
    const before = await this.db.get('SELECT exp, level FROM profiles WHERE user_id=?', [userId]);
    if (!before) return null;
    const exp = before.exp + amount, level = levelForExp(exp);
    await this.db.run('UPDATE profiles SET exp=?, level=?, updated_at=? WHERE user_id=?', [exp, level, this.iso(), userId]);
    return { exp, level, leveledUp: level > before.level };
  }
}
