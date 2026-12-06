// Client-side mirror of the authoritative server state. Pure logic (no DOM, no Phaser): easy to test.
import { QUEST_MAP } from '../../../shared/quests.js';
import { tn } from './i18n.js';

export class GameState {
  constructor(myId) { this.myId = myId; this.reset(); this.subs = new Set(); }
  reset() {
    Object.assign(this, { roomCode: null, mode: 'story', finished: false, ship: { fuel: 0, power: 0, integrity: 0 }, stock: {}, taken: new Set(), beacons: [], scanned: new Set(),
      puzzles: new Map(), quests: [], players: new Map(), stats: { health: 100, oxygen: 100, energy: 100, temperature: 22 }, inventory: [], selected: 0, area: 'ship',
      codes: new Map(), cycles: new Map(), sector: null, revealed: [], nav: null, result: null });
  }
  subscribe(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
  notify(kind, data) { this.subs.forEach((f) => f(kind, data)); }

  load(s) {
    this.reset();
    this.cycles = new Map(Object.entries(s.cycles ?? {}).map(([a, c]) => [a, { ...c, at: Date.now() }])); this.sector = s.sector ?? null;
    Object.assign(this, { roomCode: s.roomCode, mode: s.mode, finished: !!s.finished, ship: s.ship, stock: s.stock, beacons: s.beacons ?? [], quests: s.quests });
    this.taken = new Set(s.taken); this.scanned = new Set(s.scanned ?? []);
    for (const p of s.puzzles) this.puzzles.set(p.id, p);
    for (const p of s.players) this.players.set(p.userId, { ...p, tx: p.x, ty: p.y });
    if (s.you) { const { inventory, area, x, y, ...stats } = s.you; this.stats = stats; this.inventory = inventory; this.area = area; this.spawn = { x, y }; }
    this.notify('load');
  }
  get me() { return this.players.get(this.myId); }
  item(slot) { return this.inventory[slot] ?? null; }
  count(id) { return this.inventory.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0); }
  selectedItem() { return this.item(this.selected)?.id ?? null; }
  select(slot) { if (slot >= 0 && slot < 4) { this.selected = slot; this.notify('select', slot); } }
  questsByStatus(status) { return this.quests.filter((q) => q.status === status).map((q) => ({ ...q, def: q.def ?? QUEST_MAP[q.id] })); }
  isSolved(puzzleId) { return !!this.puzzles.get(puzzleId)?.solved; }
  teammates() { return [...this.players.values()].filter((p) => p.userId !== this.myId); }

  // Returns false for events this class does not know about.
  apply(ev, p) {
    switch (ev) {
      case 'players:state':
        for (const u of p) {
          const cur = this.players.get(u.userId) ?? { userId: u.userId };
          const next = { ...cur, ...u, tx: u.x, ty: u.y };
          // Keep the displayed position (smoothing / local prediction); only snap when unknown or the area changed.
          if (cur.x !== undefined && cur.area === u.area) { next.x = cur.x; next.y = cur.y; }
          this.players.set(u.userId, next);
        }
        break;
      case 'player:connection': { const u = this.players.get(p.userId); if (u) u.connected = p.connected; break; }
      case 'player:left': this.players.delete(p.userId); break;
      case 'item:picked': this.taken.add(p.entityId); break;
      case 'item:respawned': this.taken.delete(p.entityId); break;
      case 'quest:progress': { const q = this.quests.find((x) => x.id === p.id); if (q) q.progress = p.progress; break; }
      case 'quest:unlocked': { const q = this.quests.find((x) => x.id === p.id); if (q) q.status = 'active'; this.toast('info', `quest:new:${p.id}`); break; }
      case 'quest:completed': { const q = this.quests.find((x) => x.id === p.id); if (q) { q.status = 'completed'; q.progress = (q.def ?? QUEST_MAP[p.id]).objectives.map((o) => o.count); } this.toast('good', `quest:done:${p.id}`); break; }
      case 'puzzle:update': this.puzzles.set(p.id, p); break;
      case 'puzzle:solved': { const cur = this.puzzles.get(p.id) ?? { id: p.id }; this.puzzles.set(p.id, { ...cur, solved: true }); this.toast('good', 'puzzle'); break; }
      case 'puzzle:code': this.codes.set(p.id, p); this.toast('info', `code:${p.id}`); break;
      case 'storm:update': this.cycles.set(p.area, { ...p, at: Date.now() }); break;
      case 'sector:start': {
        this.quests = p.quests; this.puzzles = new Map(p.puzzles.map((x) => [x.id, x])); this.taken = new Set(p.taken); this.beacons = []; this.scanned = new Set(); this.revealed = []; this.codes = new Map();
        this.cycles = new Map(Object.entries(p.cycles ?? {}).map(([a, c]) => [a, { ...c, at: Date.now() }])); this.sector = { n: p.n, planet: p.planet, cleared: this.sector?.cleared ?? 0 }; break;
      }
      case 'sector:cleared': this.sector = { ...(this.sector ?? {}), cleared: p.cleared }; this.toast('good', `sector:${p.cleared}`); break;
      case 'ship:update': this.ship = p; break;
      case 'stats:update': this.stats = p; break;
      case 'inventory:update': this.inventory = p.slots; break;
      case 'storage:update': this.stock = p.stock; break;
      case 'survival:warning': this.toast('warn', `warn.${p.kind}`); break;
      case 'beacon:placed': this.beacons.push(p); if (this.beacons.length > 4) this.beacons.shift(); break;
      case 'scan:result': this.revealed = p.found; break;
      case 'nav:result': this.nav = p; break;
      case 'player:teleport': case 'player:respawn': case 'game:correct': {
        const me = this.me; if (me) Object.assign(me, { x: p.x, y: p.y, tx: p.x, ty: p.y, area: p.area ?? me.area });
        this.area = p.area ?? this.area; break;
      }
      case 'achievement:unlocked': this.toast('good', `ach:${p.id}`); break;
      case 'player:levelUp': this.toast('good', `level:${p.level}`); break;
      case 'game:victory': case 'game:over': this.finished = true; this.result = { ...p, ok: ev === 'game:victory' }; break;
      default: return false;
    }
    this.notify(ev, p);
    return true;
  }
  toast(level, key) { this.notify('toast', { level, key }); }

  // Smoothly move remote players toward their last known server position.
  interpolate(dtSec) {
    const k = 1 - Math.exp(-12 * dtSec);
    for (const p of this.players.values()) {
      if (p.userId === this.myId) continue;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
    }
  }
  // Countdown of the current area's environmental cycle, derived from the last server update.
  cycleView(area = this.area, now = Date.now()) { const c = this.cycles.get(area); if (!c) return null; const ms = Math.max(0, c.msToChange - (now - c.at)); return { kind: c.kind, active: c.active, sec: Math.ceil(ms / 1000), soon: !c.active && ms <= 6000 }; }
  stormView(now) { return this.cycleView('dustra', now); }
  objectiveText(def) { return def.objectives.map((o, i) => ({ text: tn(o.text), count: o.count, i })); }
}
