import { CHARACTERS } from '../../shared/characters.js';
import { ITEMS, RECIPES } from '../../shared/items.js';
import { AREAS, ZONES, PICKUPS, PUZZLES, TARGETS, SHIP_ROOMS, PLANETS, CYCLES, dist, inRect, near } from '../../shared/world.js';
import { QUESTS, QUEST_MAP, FINAL_QUEST_ID, questClosure } from '../../shared/quests.js';
import { o as objective } from '../../shared/planets/helpers.js';
import { ANIMATIONS, MAX_MOVE_SPEED, MODES, PICKUP_RANGE, STAT_MAX } from '../../shared/constants.js';
import { levelForExp } from '../../shared/progression.js';
import { isNum } from '../utils/validate.js';
import { Inventory } from './Inventory.js';
import { QuestEngine } from './QuestEngine.js';
import { PuzzleEngine } from './PuzzleEngine.js';

const TOOL_STOCK = { scanner: 1, repair_tool: 1, beacon: 1 };
const SHIP_DELIVERY_EFFECT = { energy_cell: 'power', fuel: 'fuel' };

export class GameSession {
  constructor({ roomCode, mode = 'story', missionId = null, members, completedQuests = [], persistence = null, rand = Math.random, now = Date.now, emit = () => {}, logger = console }) {
    Object.assign(this, { roomCode, mode, persistence, rand, now, logger });
    this.emitRaw = emit;
    this.startedAt = now();
    this.finished = false;
    this.acc = 0;
    this.dirty = new Set();
    this.pendingWrites = Promise.resolve();
    this.reached = new Set();
    this.scanned = new Set();
    this.taken = new Map(); // entityId -> respawn timestamp (or null)
    this.deaths = 0; this.stormActive = false; this.stormWarned = false;
    this.cfg = MODES[mode] ?? {};
    this.goalQuestId = mode === 'mission' ? missionId : FINAL_QUEST_ID;
    this.beacons = [];
    this.toolStock = { ...TOOL_STOCK };
    this.ship = { fuel: 0, power: 0, integrity: 60 };
    this.players = new Map();
    members.forEach((m, i) => this.players.set(m.userId, this.makePlayer(m, i)));

    const story = mode === 'story', questMode = story || mode === 'challenge' || mode === 'mission';
    const preDone = mode === 'story' ? completedQuests : mode === 'mission' ? [...questClosure(missionId)] : [];
    this.cycleEpoch = this.startedAt; this.cycleState = {}; this.sector = 0; this.sectorsCleared = 0;
    this.quests = new QuestEngine(questMode ? QUESTS : [], preDone, this.questCallbacks());
    this.puzzles = this.makePuzzles();
    if (mode === 'mission') this.setupMission(preDone);
    if (mode === 'endless') { this.endlessSeed = Math.floor(rand() * 7); this.startSector(1); }
  }

  questCallbacks() {
    return { onProgress: (id, progress) => this.emit('quest:progress', { id, progress }), onUnlock: (q) => this.emit('quest:unlocked', { id: q.id }), onComplete: (q) => this.questCompleted(q) };
  }
  makePuzzles() {
    return new PuzzleEngine({
      now: this.now, rand: this.rand, emit: (e, p, to) => this.emit(e, p, to),
      connectedCount: () => [...this.players.values()].filter((p) => p.connected).length,
      onSolved: (id) => this.quests.progress('puzzle', id),
      consume: (p, id, n) => { if (!p.inventory.remove(id, n)) return false; this.sendInventory(p); return true; },
    });
  }

  // Mission Mode: skip the prerequisites (mark their puzzles solved) and start everyone on the planet.
  setupMission(done) {
    for (const id of done) for (const o of QUESTS.find((q) => q.id === id).objectives) if (o.type === 'puzzle') this.puzzles.markSolved(o.target);
    for (const id of done) for (const o of QUESTS.find((q) => q.id === id).objectives) if (o.type === 'reach') this.reached.add(o.target);
    for (const id of done) for (const o of QUESTS.find((q) => q.id === id).objectives) if (o.type === 'scan') this.scanned.add(o.target);
    const planet = QUEST_MAP[this.goalQuestId]?.planet ?? 'verdant', sp = AREAS[planet].spawn;
    [...this.players.values()].forEach((p, i) => { Object.assign(p, { area: planet, x: sp.x + 40 * i, y: sp.y }); p.inventory.add('scanner', 1); if (planet === 'frost') p.inventory.add('fuel', 3); });
  }

  emit(event, payload, toUserId = null) { this.emitRaw(event, payload, toUserId); }

  makePlayer(m, i) {
    const ch = CHARACTERS[m.character], inv = new Inventory();
    for (const [id, qty] of ch.startItems) inv.add(id, qty);
    const s = AREAS.ship.spawn;
    return { userId: m.userId, username: m.username, character: m.character, outfit: m.outfit ?? 'default', area: 'ship', x: s.x + (i - 1.5) * 60, y: s.y, vx: 0, vy: 0,
      anim: 'idle', facing: 1, health: 100, oxygen: 100, energy: 100, temperature: 22, inventory: inv, connected: true, alive: true,
      lastMoveAt: this.now(), exp: 0, flashlightOn: false, cooldowns: {}, warned: {} };
  }

  pos(p) { return { x: p.x, y: p.y, area: p.area }; }
  player(userId) { return this.players.get(userId); }
  stats(p) { return { health: p.health, oxygen: p.oxygen, energy: p.energy, temperature: p.temperature }; }
  sendInventory(p) { this.emit('inventory:update', { slots: p.inventory.toJSON() }, p.userId); }
  cooling(p, key, ms) { const t = this.now(); if ((p.cooldowns[key] ?? 0) > t) return true; p.cooldowns[key] = t + ms; return false; }

  // ---- movement ---------------------------------------------------------
  applyMove(userId, m) {
    const p = this.player(userId);
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    if (!m || ![m.x, m.y, m.vx, m.vy].every(isNum) || !ANIMATIONS.includes(m.anim) || (m.facing !== 1 && m.facing !== -1)) return { ok: false, error: 'BAD_INPUT', correct: this.pos(p) };
    const a = AREAS[p.area];
    if (m.x < 0 || m.x > a.width || m.y < 0 || m.y > a.height) return { ok: false, error: 'OUT_OF_BOUNDS', correct: this.pos(p) };
    const t = this.now(), dt = Math.max(t - p.lastMoveAt, 50) / 1000;
    if (Math.hypot(m.x - p.x, m.y - p.y) > MAX_MOVE_SPEED * dt + 40) return { ok: false, error: 'MOVE_REJECTED', correct: this.pos(p) };
    Object.assign(p, { x: m.x, y: m.y, vx: m.vx, vy: m.vy, anim: m.anim, facing: m.facing, lastMoveAt: t });
    this.dirty.add(userId);
    this.puzzles.onPlayerMoved(p);
    for (const z of Object.values(ZONES)) {
      if (z.area === p.area && inRect(p, z) && !this.reached.has(z.id)) { this.reached.add(z.id); this.quests.progress('reach', z.id); }
    }
    return { ok: true };
  }
  flush() {
    if (!this.dirty.size) return;
    const list = [...this.dirty].map((u) => { const p = this.players.get(u); return p && { userId: u, area: p.area, x: p.x, y: p.y, vx: p.vx, vy: p.vy, anim: p.anim, facing: p.facing, flashlightOn: p.flashlightOn, health: p.health, oxygen: p.oxygen }; }).filter(Boolean);
    this.dirty.clear();
    this.emit('players:state', list);
  }

  // ---- items ------------------------------------------------------------
  pickup(userId, entityId) {
    const p = this.player(userId), def = PICKUPS[entityId];
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    if (!def) return { ok: false, error: 'UNKNOWN_ENTITY' };
    if (this.taken.has(entityId)) return { ok: false, error: 'ALREADY_TAKEN' };
    if (p.area !== def.area || dist(p, def) > PICKUP_RANGE) return { ok: false, error: 'TOO_FAR' };
    if (def.gatedBy && !this.puzzles.isSolved(def.gatedBy)) return { ok: false, error: 'LOCKED' };
    if (!p.inventory.add(def.item, def.qty)) return { ok: false, error: 'INVENTORY_FULL' };
    this.taken.set(entityId, this.cfg.respawnMs && !def.gatedBy ? this.now() + this.cfg.respawnMs : null);
    this.quests.progress('collect', def.item, def.qty);
    this.emit('item:picked', { entityId, by: p.userId });
    this.sendInventory(p);
    return { ok: true, item: def.item, qty: def.qty };
  }

  craft(userId, recipeId) {
    const p = this.player(userId), r = RECIPES[recipeId];
    if (!p || !r) return { ok: false, error: 'UNKNOWN_RECIPE' };
    if (p.area !== 'ship') return { ok: false, error: 'SHIP_ONLY' };
    const inv = p.inventory.clone();
    for (const [id, n] of Object.entries(r.needs)) if (!inv.remove(id, n)) return { ok: false, error: 'MISSING_INGREDIENTS' };
    for (const [id, n] of Object.entries(r.gives)) if (!inv.add(id, n)) return { ok: false, error: 'INVENTORY_FULL' };
    p.inventory = inv; this.sendInventory(p);
    return { ok: true };
  }

  useItem(userId, itemId) {
    const p = this.player(userId);
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    if (!ITEMS[itemId] || !p.inventory.has(itemId)) return { ok: false, error: 'NO_ITEM' };
    switch (itemId) {
      case 'oxygen_tank': p.inventory.remove(itemId, 1); p.oxygen = Math.min(STAT_MAX.oxygen, p.oxygen + 50); this.sendInventory(p); this.sendStats(p); return { ok: true };
      case 'battery': p.inventory.remove(itemId, 1); p.energy = Math.min(STAT_MAX.energy, p.energy + 40); this.sendInventory(p); this.sendStats(p); return { ok: true };
      case 'flashlight':
        if (!p.flashlightOn && p.energy <= 0) return { ok: false, error: 'NO_ENERGY' };
        p.flashlightOn = !p.flashlightOn; this.dirty.add(userId); return { ok: true, on: p.flashlightOn };
      case 'beacon':
        if (this.cooling(p, 'beacon', 10_000)) return { ok: false, error: 'COOLDOWN' };
        this.beacons.push({ by: userId, area: p.area, x: p.x, y: p.y }); if (this.beacons.length > 4) this.beacons.shift();
        this.emit('beacon:placed', { by: userId, area: p.area, x: p.x, y: p.y }); return { ok: true };
      case 'scanner':
        if (this.cooling(p, 'scanner', 3000)) return { ok: false, error: 'COOLDOWN' };
        return this.scan(p, 300, ['pickups', 'puzzles', 'targets']);
      case 'repair_tool': {
        if (p.area !== 'ship' || !near(p, TARGETS.engine_panel, 200)) return { ok: false, error: 'NOT_NEAR_ENGINE' };
        if (this.cooling(p, 'repair', 3000)) return { ok: false, error: 'COOLDOWN' };
        this.ship.integrity = Math.min(100, this.ship.integrity + 5); this.emit('ship:update', { ...this.ship }); return { ok: true };
      }
      default: return { ok: false, error: 'NOT_USABLE' };
    }
  }

  scan(p, radius, kinds) {
    const found = [];
    if (kinds.includes('pickups')) for (const d of Object.values(PICKUPS)) if (!this.taken.has(d.id) && d.area === p.area && dist(p, d) <= radius) found.push({ kind: 'pickup', id: d.id, item: d.item, x: d.x, y: d.y, locked: !!d.gatedBy && !this.puzzles.isSolved(d.gatedBy) });
    if (kinds.includes('puzzles') || kinds.includes('targets')) for (const t of Object.values(TARGETS)) if (t.area === p.area && dist(p, t) <= radius && (t.kind !== 'puzzle' || !this.puzzles.isSolved(t.puzzleId))) found.push({ kind: t.kind, id: t.id, x: t.x, y: t.y });
    this.emit('scan:result', { found }, p.userId);
    return { ok: true, count: found.length };
  }

  useSkill(userId) {
    const p = this.player(userId);
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    const sk = CHARACTERS[p.character].skill;
    if (this.cooling(p, 'skill', sk.cooldownMs)) return { ok: false, error: 'COOLDOWN' };
    const refund = () => { p.cooldowns.skill = 0; };
    switch (sk.id) {
      case 'quick_repair':
        if (p.area !== 'ship') { refund(); return { ok: false, error: 'SHIP_ONLY' }; }
        this.ship.integrity = Math.min(100, this.ship.integrity + 10); this.emit('ship:update', { ...this.ship }); return { ok: true };
      case 'deep_scan': return this.scan(p, 800, ['pickups', 'puzzles', 'targets']);
      case 'sense': return this.scan(p, 700, ['pickups']);
      case 'nav_ping': {
        const pad = TARGETS[PLANETS[p.area]?.pad ?? 'landing_pad'], open = Object.values(TARGETS).filter((t) => t.kind === 'puzzle' && !this.puzzles.isSolved(t.puzzleId) && t.area === p.area);
        open.sort((a, b) => dist(p, a) - dist(p, b));
        this.emit('nav:result', { landingPad: { x: pad.x, y: pad.y, area: pad.area }, nearestPuzzle: open[0] ? { id: open[0].id, x: open[0].x, y: open[0].y } : null }, p.userId);
        return { ok: true };
      }
      default: refund(); return { ok: false, error: 'NO_SKILL' };
    }
  }

  // ---- interaction ------------------------------------------------------
  interact(userId, targetId, data = {}) {
    const p = this.player(userId), t = TARGETS[targetId];
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    if (!t) return { ok: false, error: 'UNKNOWN_TARGET' };
    if (!near(p, t)) return { ok: false, error: 'TOO_FAR' };
    if (t.kind === 'puzzle') return this.puzzles.interact(p, t.puzzleId, t.part, data);
    let result = { ok: true };
    if (t.kind === 'deliver') result = this.deliver(p, t);
    else if (t.kind === 'storage') {
      const id = data.itemId;
      if (!(id in this.toolStock)) return { ok: false, error: 'UNKNOWN_ITEM' };
      if (p.inventory.has(id)) return { ok: false, error: 'ALREADY_HAVE' };
      if (this.toolStock[id] < 1) return { ok: false, error: 'OUT_OF_STOCK' };
      if (!p.inventory.add(id, 1)) return { ok: false, error: 'INVENTORY_FULL' };
      this.toolStock[id]--; this.sendInventory(p); this.emit('storage:update', { stock: { ...this.toolStock } });
    } else if (t.kind === 'heal') {
      if (this.cooling(p, 'heal', 30_000)) return { ok: false, error: 'COOLDOWN' };
      p.health = Math.min(STAT_MAX.health, p.health + 30); this.sendStats(p);
    } else if (t.kind === 'scan') {
      if (!p.inventory.has('scanner')) return { ok: false, error: 'NEED_TOOL', tool: 'scanner' };
      this.scanned.add(t.id);
      if (t.reveals) this.puzzles.reveal(p, t.reveals);
    } else if (t.kind === 'pad') return { ok: true, hint: 'use travel' };
    this.quests.progress(t.kind === 'scan' ? 'scan' : 'interact', t.id);
    return result;
  }

  deliver(p, t) {
    const delivered = []; let missingTool = null;
    for (const d of this.quests.pendingDeliveries(t.id)) {
      if (d.tool && !p.inventory.has(d.tool)) { missingTool = d.tool; continue; }
      const n = Math.min(d.remaining, p.inventory.count(d.item));
      if (n <= 0) continue;
      p.inventory.remove(d.item, n);
      const eff = SHIP_DELIVERY_EFFECT[d.item];
      if (eff) this.ship[eff] += n;
      if (d.item === 'metal') this.ship.integrity = Math.min(100, this.ship.integrity + 5 * n);
      delivered.push({ item: d.item, qty: n });
      this.quests.addProgress(d.questId, d.idx, n);
    }
    if (delivered.length) { this.sendInventory(p); this.emit('ship:update', { ...this.ship }); }
    return { ok: true, delivered, missingTool };
  }

  travel(userId, to) {
    const p = this.player(userId);
    if (!p || !p.alive) return { ok: false, error: 'NOT_IN_GAME' };
    if (PLANETS[to] && p.area === 'ship') {
      if (!near(p, TARGETS.cockpit_console)) return { ok: false, error: 'TOO_FAR' };
      if (this.mode === 'story') {
        if (!this.quests.isCompleted('main_boot')) return { ok: false, error: 'SHIP_NOT_BOOTED' };
        if (!PLANETS[to].requires.every((q) => this.quests.isCompleted(q))) return { ok: false, error: 'PLANET_LOCKED' };
      }
    } else if (to === 'ship' && PLANETS[p.area]) {
      if (!near(p, TARGETS[PLANETS[p.area].pad], 200)) return { ok: false, error: 'TOO_FAR' };
    } else return { ok: false, error: 'INVALID_TRAVEL' };
    this.puzzles.release(userId);
    p.area = to; p.x = AREAS[to].spawn.x; p.y = AREAS[to].spawn.y; p.vx = p.vy = 0; p.lastMoveAt = this.now();
    this.emit('player:teleport', this.pos(p), userId); this.dirty.add(userId);
    return { ok: true, ...this.pos(p) };
  }

  puzzleInput(userId, puzzleId, value) {
    const p = this.player(userId);
    return p?.alive ? this.puzzles.input(p, puzzleId, value) : { ok: false, error: 'NOT_IN_GAME' };
  }

  // ---- connection / lifecycle --------------------------------------------
  setConnected(userId, connected) {
    const p = this.player(userId); if (!p) return;
    p.connected = connected;
    if (!connected) { p.vx = p.vy = 0; p.anim = 'idle'; p.flashlightOn = false; this.puzzles.release(userId); }
    this.dirty.add(userId);
    this.emit('player:connection', { userId, connected });
  }
  removePlayer(userId) { this.puzzles.release(userId); this.players.delete(userId); this.emit('player:left', { userId }); }

  // ---- survival ----------------------------------------------------------
  // Periodic environmental cycles (sandstorm, blizzard, tide, eruption, blackout, pulse) computed from the session clock,
  // so every client can count down locally from the last server update.
  cycleInfo(area) {
    const c = CYCLES[area]; if (!c) return null;
    const elapsed = (this.now() - this.cycleEpoch) % c.periodMs, calm = c.periodMs - c.durationMs, active = elapsed >= calm;
    return { area, kind: c.kind, active, msToChange: active ? c.periodMs - elapsed : calm - elapsed };
  }
  stormInfo() { return this.cycleInfo('dustra'); } // kept for the DUSTRA tests
  allCycles() { return Object.fromEntries(Object.keys(CYCLES).map((a) => [a, this.cycleInfo(a)])); }
  cycleStep() {
    for (const area of Object.keys(CYCLES)) {
      const c = CYCLES[area], info = this.cycleInfo(area), st = (this.cycleState[area] ??= { active: false, warned: false });
      if (info.active !== st.active || (!info.active && info.msToChange <= c.warnMs && !st.warned)) {
        st.active = info.active; st.warned = !info.active && info.msToChange <= c.warnMs; this.emit('storm:update', info);
      }
      if (info.active) st.warned = false;
    }
  }
  inShelter(p) { return Object.values(ZONES).some((z) => z.shelter && z.area === p.area && inRect(p, z)); }
  exposed(p) {
    const c = CYCLES[p.area], st = this.cycleState[p.area];
    if (!c || !st?.active) return false;
    return c.affects === 'exposed' ? !this.inShelter(p) : c.affects.some((id) => ZONES[id] && inRect(p, ZONES[id]));
  }
  diffMult() { return this.mode === 'endless' ? 1 + 0.12 * Math.max(0, this.sector - 1) : 1; }
  tick(dtMs) {
    this.acc += dtMs; this.cycleStep();
    while (this.acc >= 1000) { this.acc -= 1000; this.survivalStep(); }
    const t = this.now();
    for (const [id, at] of this.taken) if (at && t >= at) { this.taken.delete(id); this.emit('item:respawned', { entityId: id }); }
    if (!this.finished && this.cfg.timeLimitMs && t - this.startedAt > this.cfg.timeLimitMs) this.finish({ success: false, reason: 'timeout' });
    this.flush();
  }
  sendStats(p) { this.emit('stats:update', this.stats(p), p.userId); }
  warn(p, kind, active) {
    if (active && !p.warned[kind]) { p.warned[kind] = true; this.emit('survival:warning', { kind }, p.userId); }
    else if (!active) p.warned[kind] = false;
  }
  survivalStep() {
    const diff = this.diffMult();
    for (const p of this.players.values()) {
      if (!p.connected || !p.alive) continue;
      const onShip = p.area === 'ship', zones = Object.values(ZONES).filter((z) => z.area === p.area && inRect(p, z));
      const hz = zones.filter((z) => z.hazard).map((z) => z.hazard), c = CYCLES[p.area], exposed = this.exposed(p), eff = exposed ? c.effect : {};
      const warm = zones.some((z) => z.warm), inAir = zones.some((z) => z.air);
      const oxyMult = hz.reduce((m, h) => m * (h.oxygenMult ?? 1), 1) * (this.cfg.oxygenMult ?? 1) * (eff.oxygenMult ?? 1) * diff;
      let target = onShip || warm ? 22 : PLANETS[p.area]?.baseTemp ?? 26;
      target = Math.max(target, ...hz.map((h) => h.temp ?? -99));
      if (exposed && eff.coldTarget !== undefined && !warm) target = Math.min(target, eff.coldTarget);
      p.temperature += Math.max(-5, Math.min(5, target - p.temperature));
      if (onShip) { p.oxygen += 5; p.energy += 1; } else { p.oxygen -= 0.5 * oxyMult; p.energy -= 0.1; }
      if (inAir) p.oxygen += 10;
      const dark = hz.some((h) => h.dark) && !p.flashlightOn;
      if (dark) p.energy -= 5;
      if (eff.energyDrain) p.energy -= eff.energyDrain * diff;
      if (p.flashlightOn) { p.energy -= 0.3; if (p.energy <= 0) p.flashlightOn = false; }
      if (p.temperature <= 0) p.energy -= 0.8;
      p.oxygen = Math.max(0, Math.min(STAT_MAX.oxygen, p.oxygen)); p.energy = Math.max(0, Math.min(STAT_MAX.energy, p.energy));
      const lava = hz.reduce((n, h) => n + (h.damage ?? 0), 0);
      if (lava) p.health -= lava; if (eff.damage) p.health -= eff.damage * diff;
      if (p.temperature >= 40) p.health -= 1.5;
      if (p.temperature <= -15) p.health -= 1.2;
      if (dark && p.energy <= 0) p.health -= 1;
      if (p.oxygen <= 0) p.health -= 2;
      else if (onShip && p.health < STAT_MAX.health) p.health += inRect(p, SHIP_ROOMS.medical) ? 3 : 1;
      p.health = Math.min(STAT_MAX.health, p.health);
      this.warn(p, 'oxygen_low', p.oxygen < 30); this.warn(p, 'oxygen_critical', p.oxygen < 10);
      this.warn(p, 'energy_low', p.energy < 20); this.warn(p, 'overheat', p.temperature >= 40); this.warn(p, 'cold', p.temperature <= 0);
      this.warn(p, 'lava', lava > 0); this.warn(p, 'dark', dark); if (c) this.warn(p, c.warn ?? c.kind, exposed); this.warn(p, 'health_low', p.health < 30);
      if (p.health <= 0) this.respawn(p); else this.sendStats(p);
    }
  }
  respawn(p) {
    this.puzzles.release(p.userId);
    this.deaths++;
    const r = AREAS.ship.respawn;
    Object.assign(p, { area: 'ship', x: r.x, y: r.y, vx: 0, vy: 0, health: 50, oxygen: 100, energy: Math.max(p.energy, 30), lastMoveAt: this.now() });
    p.temperature = 22;
    this.emit('player:respawn', this.pos(p), p.userId); this.sendStats(p); this.dirty.add(p.userId);
    if ((this.mode === 'survival' || this.mode === 'endless') && !this.finished && this.deaths >= this.cfg.maxDeaths) this.finish({ success: false, reason: 'overrun' });
  }

  // ---- quests / persistence ----------------------------------------------
  questCompleted(q) {
    this.emit('quest:completed', { id: q.id, exp: q.rewards.exp });
    if (this.mode === 'endless') return this.sectorCleared();
    for (const p of this.players.values()) {
      p.exp += q.rewards.exp;
      for (const it of q.rewards.items) if (p.connected) p.inventory.add(it.id, it.qty);
      if (p.connected && q.rewards.items.length) this.sendInventory(p);
    }
    if (this.mode === 'story' && this.persistence) {
      // Serialise writes so exp/progress updates never interleave.
      this.pendingWrites = this.pendingWrites.then(() => this.persist(q)).catch((e) => this.logger.error?.('[session] persist failed', e));
    }
    if (q.id === this.goalQuestId) this.finish({ success: true });
  }
  flushWrites() { return this.pendingWrites; }
  async persist(q) {
    const completed = this.quests.completedIds();
    for (const p of this.players.values()) {
      await this.persistence.recordQuest(p.userId, q.id, this.roomCode, q.rewards.exp);
      await this.persistence.saveStory(p.userId, completed);
      const r = await this.persistence.addExp(p.userId, q.rewards.exp);
      if (r?.leveledUp) this.emit('player:levelUp', { level: r.level }, p.userId);
      await this.unlockAchievements(p, { questId: q.id, level: r?.level });
    }
  }
  async unlockAchievements(p, ctx) {
    for (const id of (await this.persistence.checkAchievements?.(p.userId, ctx)) ?? []) this.emit('achievement:unlocked', { id }, p.userId);
  }
  finish({ success = true, reason = null } = {}) {
    if (this.finished) return;
    this.finished = true;
    const survivedMs = this.now() - this.startedAt;
    if (this.mode !== 'story' && this.persistence) {
      for (const p of this.players.values()) {
        if (this.mode === 'survival') p.exp = Math.floor(survivedMs / 60_000) * 10;
        if (this.mode === 'endless') p.exp = this.sectorsCleared * (this.cfg.sectorExp ?? 50);
        if (this.mode === 'free' || p.exp <= 0) continue;
        this.pendingWrites = this.pendingWrites.then(async () => {
          const r = await this.persistence.addExp(p.userId, p.exp);
          if (r?.leveledUp) this.emit('player:levelUp', { level: r.level }, p.userId);
          await this.unlockAchievements(p, { level: r?.level, sectors: this.sectorsCleared });
        }).catch((e) => this.logger.error?.('[session] finish persist failed', e));
      }
    }
    this.emit(success ? 'game:victory' : 'game:over', { success, reason, mode: this.mode, durationMs: survivedMs, deaths: this.deaths, sectors: this.sectorsCleared, completed: this.quests.completedIds(),
      players: [...this.players.values()].map((p) => ({ userId: p.userId, username: p.username, character: p.character, exp: p.exp, level: levelForExp(p.exp) })) });
  }

  // ---- Endless Space: an endless chain of procedurally assembled sectors across the planets ----
  questSnapshot() {
    const snap = this.quests.snapshot();
    return this.mode === 'endless' ? snap.map((q) => ({ ...q, def: this.quests.defs.get(q.id) })) : snap;
  }
  makeSectorQuest(n, planet) {
    const items = {};
    for (const d of Object.values(PICKUPS)) if (d.area === planet && !d.gatedBy && d.item !== 'fuel') items[d.item] = (items[d.item] ?? 0) + d.qty;
    const [item, total] = Object.entries(items).sort((a, b) => b[1] - a[1])[0] ?? [];
    const okTypes = ['hold_switch', 'dual_console', 'co_lift', 'power_relay', 'mirror_chain', 'signal_code'];
    const puzzles = Object.values(PUZZLES).filter((pz) => pz.area === planet && okTypes.includes(pz.type));
    const shelter = Object.values(ZONES).find((z) => z.area === planet && z.shelter);
    const obj = [];
    if (item) obj.push(objective(`o${obj.length + 1}`, 'collect', item, Math.min(total, 2 + Math.floor(n / 2)), `Thu thập ${ITEMS[item].name.vi}`, `Collect ${ITEMS[item].name.en}`));
    if (puzzles.length) { const pz = puzzles[n % puzzles.length]; obj.push(objective(`o${obj.length + 1}`, 'puzzle', pz.id, 1, 'Giải câu đố của khu vực', 'Solve the sector puzzle')); }
    if (shelter && n >= 3) obj.push(objective(`o${obj.length + 1}`, 'reach', shelter.id, 1, 'Tìm nơi trú ẩn', 'Find the shelter'));
    const P = planet.toUpperCase();
    return { id: `endless_${n}`, type: 'main', requires: [], name: { vi: `Khu vực ${n}: ${P}`, en: `Sector ${n}: ${P}` }, desc: { vi: `Hoàn thành mọi mục tiêu để nhảy tới khu vực kế tiếp. Độ khó tăng dần.`, en: 'Finish every objective to jump to the next sector. Difficulty keeps rising.' }, objectives: obj, rewards: { exp: 0, items: [] } };
  }
  startSector(n) {
    const order = ['verdant', 'dustra', 'frost', 'crystal', 'aquaria', 'ignis', 'nexus'], planet = order[(n - 1 + this.endlessSeed) % order.length];
    this.sector = n; this.taken.clear(); this.reached.clear(); this.scanned.clear(); this.beacons = [];
    this.cycleEpoch = this.now(); this.cycleState = {};
    this.puzzles = this.makePuzzles();
    this.quests = new QuestEngine([this.makeSectorQuest(n, planet)], [], this.questCallbacks());
    const sp = AREAS[planet].spawn;
    [...this.players.values()].forEach((p, i) => {
      Object.assign(p, { area: planet, x: sp.x + 40 * i, y: sp.y, vx: 0, vy: 0, health: Math.min(100, p.health + 30), oxygen: 100, lastMoveAt: this.now() });
      p.inventory.add('scanner', 1); this.sendInventory(p); this.emit('player:teleport', this.pos(p), p.userId); this.dirty.add(p.userId);
    });
    this.emit('sector:start', { n, planet, quests: this.questSnapshot(), puzzles: this.puzzles.snapshot(), taken: [], cycles: this.allCycles() });
  }
  sectorCleared() {
    this.sectorsCleared++;
    for (const p of this.players.values()) p.exp = this.sectorsCleared * (this.cfg.sectorExp ?? 50);
    this.emit('sector:cleared', { n: this.sector, cleared: this.sectorsCleared });
    this.startSector(this.sector + 1);
  }

  // ---- state sync ---------------------------------------------------------
  snapshotFor(userId) {
    const me = this.player(userId);
    return {
      roomCode: this.roomCode, mode: this.mode, finished: !!this.finished, ship: { ...this.ship }, stock: { ...this.toolStock },
      taken: [...this.taken.keys()], beacons: this.beacons, scanned: [...this.scanned],
      cycles: this.allCycles(), sector: this.mode === 'endless' ? { n: this.sector, cleared: this.sectorsCleared } : null, puzzles: this.puzzles.snapshot(), quests: this.questSnapshot(),
      players: [...this.players.values()].map((p) => ({ userId: p.userId, username: p.username, character: p.character, outfit: p.outfit, connected: p.connected, area: p.area, x: p.x, y: p.y, vx: p.vx, vy: p.vy, anim: p.anim, facing: p.facing, flashlightOn: p.flashlightOn })),
      you: me && { ...this.stats(me), inventory: me.inventory.toJSON(), area: me.area, x: me.x, y: me.y },
    };
  }
}
