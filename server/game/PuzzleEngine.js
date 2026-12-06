import { PUZZLES, TARGETS, near } from '../../shared/world.js';
import { INTERACT_RANGE } from '../../shared/constants.js';

// Server-authoritative puzzle logic. Time is read lazily from now(), no timers.
export class PuzzleEngine {
  constructor({ now, rand, connectedCount, emit, onSolved, consume = () => false, defs = PUZZLES }) {
    Object.assign(this, { now, rand, connectedCount, emit, onSolved, consume });
    this.s = new Map();
    for (const d of Object.values(defs)) {
      const st = { def: d, solved: false };
      if (d.type === 'hold_switch') Object.assign(st, { holders: new Set(), latchUntil: 0 });
      if (d.type === 'dual_console') st.acts = {};
      if (d.type === 'co_lift') st.lifters = new Map();
      if (d.type === 'signal_code') st.code = Array.from({ length: d.length }, () => Math.floor(this.rand() * d.symbols));
      if (d.type === 'power_relay') st.until = {};
      if (d.type === 'mirror_chain') { const n = Object.keys(d.parts).length; st.solution = Array.from({ length: n }, () => Math.floor(this.rand() * 4)); st.angles = st.solution.map((a) => (a + 1 + Math.floor(this.rand() * 3)) % 4); }
      if (d.type === 'switch_grid') this.scramble(st);
      if (d.type === 'braziers') st.until = {};
      if (d.type === 'sequence_pillars') { st.progress = 0; st.wrong = false; st.order = this.shuffle([1, 2, 3]); }
      this.s.set(d.id, st);
    }
  }
  shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
  // Lights-out line: pressing switch i flips i-1, i, i+1. Start from "all on" and apply a random non-trivial set of presses.
  scramble(st) {
    const n = Object.keys(st.def.parts).length, press = (lights, i) => { for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < n) lights[j] = !lights[j]; };
    for (let guard = 0; guard < 50; guard++) {
      const presses = []; for (let i = 0; i < n; i++) if (this.rand() > 0.45 || (guard > 20 && i === guard % n)) presses.push(i);
      const lights = Array(n).fill(true); presses.forEach((i) => press(lights, i));
      if (presses.length && !lights.every(Boolean)) { st.lights = lights; st.solution = presses; return; }
    }
    st.lights = Array(n).fill(true); st.lights[0] = false; st.lights[1] = false; st.solution = [0]; // deterministic fallback (one press fixes it)
  }
  // Privately tell one player a puzzle's secret (e.g. the pillar order found on a glyph wall).
  reveal(p, puzzleId) {
    const st = this.s.get(puzzleId); if (!st || st.solved) return false;
    const code = st.order ?? (st.def.type === 'switch_grid' ? st.solution.map((i) => i + 1) : null); if (!code) return false;
    this.emit('puzzle:code', { id: puzzleId, code }, p.userId); return true;
  }
  isSolved(id) { return !!this.s.get(id)?.solved; }
  markSolved(id) { const st = this.s.get(id); if (st) st.solved = true; }
  solo() { return this.connectedCount() < 2; }

  view(st) {
    const t = this.now(), d = st.def, v = { id: d.id, type: d.type, solved: st.solved };
    if (st.solved) return v;
    if (d.type === 'hold_switch') v.open = st.holders.size > 0 || t < st.latchUntil;
    if (d.type === 'dual_console') v.active = Object.fromEntries(['a', 'b'].map((p) => [p, !!st.acts[p] && t - st.acts[p].t <= d.windowMs]));
    if (d.type === 'co_lift') v.lifting = [...st.lifters.values()].filter((x) => t - x <= d.windowMs).length;
    if (d.type === 'sequence_pillars') { v.progress = st.progress; v.done = st.order.slice(0, st.progress); v.wrong = st.wrong; }
    if (d.type === 'mirror_chain') { v.correct = st.angles.filter((a, i) => a === st.solution[i]).length; v.total = st.angles.length; v.angles = st.angles.slice(); }
    if (d.type === 'switch_grid') v.lights = st.lights.slice();
    if (d.type === 'braziers') v.relays = Object.fromEntries(Object.keys(d.parts).map((p) => [p, Math.max(0, (st.until[p] ?? 0) - t)]));
    if (d.type === 'power_relay') v.relays = Object.fromEntries(Object.keys(d.parts).map((p) => [p, Math.max(0, (st.until[p] ?? 0) - t)]));
    return v;
  }
  snapshot() { return [...this.s.values()].map((st) => this.view(st)); }
  push(st) { this.emit('puzzle:update', this.view(st)); }
  solve(st) { st.solved = true; this.emit('puzzle:update', this.view(st)); this.emit('puzzle:solved', { id: st.def.id }); this.onSolved(st.def.id); return { ok: true, solved: true }; }

  interact(p, puzzleId, part, data = {}) {
    const st = this.s.get(puzzleId), d = st?.def, t = this.now();
    if (!st) return { ok: false, error: 'UNKNOWN_PUZZLE' };
    if (st.solved) return { ok: true, already: true };
    switch (d.type) {
      case 'hold_switch':
        if (part === 'plate') {
          if (data.held === false) st.holders.delete(p.userId);
          else { st.holders.add(p.userId); if (this.solo()) st.latchUntil = t + d.latchSoloMs; }
          this.push(st); return { ok: true };
        }
        if (!(st.holders.size > 0 || t < st.latchUntil)) return { ok: false, error: 'DOOR_CLOSED' };
        if (st.holders.has(p.userId) && !this.solo()) return { ok: false, error: 'NEED_TEAMMATE' };
        return this.solve(st);
      case 'dual_console': {
        st.acts[part] = { userId: p.userId, t };
        const a = st.acts.a, b = st.acts.b;
        if (a && b && t - a.t <= d.windowMs && t - b.t <= d.windowMs && (a.userId !== b.userId || this.solo())) return this.solve(st);
        this.push(st); return { ok: true };
      }
      case 'co_lift': {
        st.lifters.set(p.userId, t);
        for (const [u, at] of st.lifters) if (t - at > d.windowMs) st.lifters.delete(u);
        if (st.lifters.size >= Math.min(2, this.connectedCount())) return this.solve(st);
        this.push(st); return { ok: true };
      }
      case 'signal_code':
        if (part === 'terminal') {
          if (!p.inventory.has('scanner')) return { ok: false, error: 'NEED_TOOL', tool: 'scanner' };
          this.emit('puzzle:code', { id: d.id, code: st.code }, p.userId); // private: only the scanning player sees it
          return { ok: true };
        }
        return { ok: true, keypad: true };
      case 'mirror_chain': {
        const i = Number(part.slice(1)) - 1; st.angles[i] = (st.angles[i] + 1) % 4;
        if (st.angles.every((a, k) => a === st.solution[k])) return this.solve(st);
        this.push(st); return { ok: true, correct: st.angles.filter((a, k) => a === st.solution[k]).length };
      }
      case 'switch_grid': {
        const i = Number(part.slice(1)) - 1;
        for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < st.lights.length) st.lights[j] = !st.lights[j];
        if (st.lights.every(Boolean)) return this.solve(st);
        this.push(st); return { ok: true };
      }
      case 'braziers': {
        if ((st.until[part] ?? 0) > t) return { ok: true, already: true };
        if (!this.consume(p, 'fuel', 1)) return { ok: false, error: 'NEED_ITEM', item: 'fuel' };
        st.until[part] = t + d.decayMs;
        if (Object.keys(d.parts).every((k) => (st.until[k] ?? 0) > t)) return this.solve(st);
        this.push(st); return { ok: true };
      }
      case 'sequence_pillars': {
        const idx = Number(part.slice(1));
        st.wrong = false;
        if (st.order[st.progress] === idx) { st.progress++; if (st.progress === st.order.length) return this.solve(st); this.push(st); return { ok: true, correct: true }; }
        st.progress = 0; st.wrong = true; this.push(st); return { ok: true, correct: false };
      }
      case 'power_relay':
        st.until[part] = t + d.decayMs;
        if (Object.keys(d.parts).every((k) => (st.until[k] ?? 0) > t)) return this.solve(st);
        this.push(st); return { ok: true };
      default: return { ok: false, error: 'UNSUPPORTED' };
    }
  }

  input(p, puzzleId, value) {
    const st = this.s.get(puzzleId);
    if (!st || st.def.type !== 'signal_code') return { ok: false, error: 'UNKNOWN_PUZZLE' };
    if (st.solved) return { ok: true, already: true };
    if (!near(p, TARGETS[`${puzzleId}.keypad`])) return { ok: false, error: 'TOO_FAR' };
    const d = st.def;
    if (!Array.isArray(value) || value.length !== d.length || !value.every((v) => Number.isInteger(v) && v >= 0 && v < d.symbols)) return { ok: false, error: 'BAD_INPUT' };
    if (value.every((v, i) => v === st.code[i])) return this.solve(st);
    return { ok: true, correct: false };
  }

  // Players holding a plate must stay close to it.
  onPlayerMoved(p) {
    for (const st of this.s.values()) {
      if (st.def.type !== 'hold_switch' || !st.holders.has(p.userId)) continue;
      const plate = TARGETS[`${st.def.id}.plate`];
      if (p.area !== plate.area || Math.hypot(p.x - plate.x, p.y - plate.y) > INTERACT_RANGE * 1.2) { st.holders.delete(p.userId); this.push(st); }
    }
  }
  release(userId) {
    for (const st of this.s.values()) if (st.holders?.delete(userId)) this.push(st);
  }
}
