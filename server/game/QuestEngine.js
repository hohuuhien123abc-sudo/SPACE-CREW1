// Team-wide quest state machine. No I/O: the owner supplies callbacks.
export class QuestEngine {
  constructor(defs, completedIds = [], { onProgress, onComplete, onUnlock } = {}) {
    this.defs = new Map(defs.map((d) => [d.id, d]));
    this.cb = { onProgress, onComplete, onUnlock };
    this.state = new Map();
    for (const d of defs) this.state.set(d.id, { status: 'locked', progress: d.objectives.map(() => 0) });
    for (const id of completedIds) {
      const s = this.state.get(id), d = this.defs.get(id);
      if (s) { s.status = 'completed'; s.progress = d.objectives.map((o) => o.count); }
    }
    this.refreshUnlocks(false);
  }
  isCompleted(id) { return this.state.get(id)?.status === 'completed'; }
  completedIds() { return [...this.state].filter(([, s]) => s.status === 'completed').map(([id]) => id); }

  refreshUnlocks(notify) {
    for (const [id, s] of this.state) {
      if (s.status !== 'locked') continue;
      if (this.defs.get(id).requires.every((r) => this.isCompleted(r))) {
        s.status = 'active';
        if (notify) this.cb.onUnlock?.(this.defs.get(id));
      }
    }
  }

  // Progress every active objective of `type` that matches `target`. Deliver objectives use addProgress().
  progress(type, target, amount = 1) {
    if (type === 'deliver') return;
    for (const [id, s] of this.state) {
      if (s.status !== 'active') continue;
      this.defs.get(id).objectives.forEach((o, i) => { if (o.type === type && o.target === target) this.addProgress(id, i, amount); });
    }
  }
  addProgress(questId, idx, n) {
    const s = this.state.get(questId), d = this.defs.get(questId);
    if (!s || s.status !== 'active') return;
    const o = d.objectives[idx];
    if (s.progress[idx] >= o.count) return;
    s.progress[idx] = Math.min(o.count, s.progress[idx] + n);
    this.cb.onProgress?.(questId, s.progress.slice());
    if (d.objectives.every((ob, k) => s.progress[k] >= ob.count)) {
      s.status = 'completed';
      this.cb.onComplete?.(d);
      this.refreshUnlocks(true);
    }
  }
  // What the active quests still want delivered at this target.
  pendingDeliveries(target) {
    const out = [];
    for (const [id, s] of this.state) {
      if (s.status !== 'active') continue;
      this.defs.get(id).objectives.forEach((o, i) => {
        if (o.type === 'deliver' && o.target === target && s.progress[i] < o.count) out.push({ questId: id, idx: i, item: o.item, tool: o.tool ?? null, remaining: o.count - s.progress[i] });
      });
    }
    return out;
  }
  snapshot() { return [...this.state].map(([id, s]) => ({ id, status: s.status, progress: s.progress.slice() })); }
}
