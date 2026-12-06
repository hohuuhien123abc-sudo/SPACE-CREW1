import Phaser from 'phaser';
import { AREAS, TARGETS, PICKUPS, ZONES, PLATFORMS, GATES, GROUND_Y, SHIP_ROOMS, PUZZLES, PLANETS, CYCLES, THEMES, inRect, dist } from '../../../shared/world.js';
import { INTERACT_RANGE, PICKUP_RANGE } from '../../../shared/constants.js';
import { ITEMS } from '../../../shared/items.js';
import { buildSpriteSheet } from '../characters/SpriteDraw.js';
import { t, tn } from '../systems/i18n.js';

const SPEED_SIDE = 220, SPEED_SHIP = 190, JUMP_V = 620, GRAVITY = 1400;
const L = (vi, en) => ({ vi, en });
const LABEL = {
  cockpit_console: L('Bảng điều khiển buồng lái', 'Cockpit console'), engine_panel: L('Bảng động cơ', 'Engine panel'), power_panel: L('Bảng năng lượng', 'Power panel'), lab_analyzer: L('Máy phân tích', 'Lab analyzer'),
  storage_locker: L('Tủ kho dụng cụ', 'Tool locker'), medical_bay: L('Giường y tế', 'Medical bay'), comms_console: L('Trạm liên lạc', 'Comms console'), landing_pad: L('Bệ hạ cánh (về tàu)', 'Landing pad (back to ship)'),
  ancient_marker: L('Cột mốc cổ (cần máy quét)', 'Ancient marker (scanner)'), 'gate_hold.plate': L('Bệ áp lực (giữ phím)', 'Pressure plate (hold)'), 'gate_hold.door': L('Cổng đá', 'Stone gate'),
  'dual_vault.a': L('Bảng điều khiển A', 'Console A'), 'dual_vault.b': L('Bảng điều khiển B', 'Console B'), 'crate_lift.crate': L('Thùng nặng (cần 2 người)', 'Heavy crate (2 players)'),
  'signal_gate.terminal': L('Trạm tín hiệu (cần máy quét)', 'Signal terminal (scanner)'), 'signal_gate.keypad': L('Bàn phím tín hiệu', 'Signal keypad'),
  dustra_pad: L('Bệ hạ cánh (về tàu)', 'Landing pad (back to ship)'), dustra_glyph: L('Tường ký hiệu (cần máy quét)', 'Glyph wall (scanner)'),
  'dustra_pillars.p1': L('Trụ đá 1', 'Pillar 1'), 'dustra_pillars.p2': L('Trụ đá 2', 'Pillar 2'), 'dustra_pillars.p3': L('Trụ đá 3', 'Pillar 3'),
  'storm_relays.r1': L('Rơ-le 1', 'Relay 1'), 'storm_relays.r2': L('Rơ-le 2', 'Relay 2'), 'storm_relays.r3': L('Rơ-le 3', 'Relay 3'),
};
const ROOM_NAME = { cockpit: L('Buồng lái', 'Cockpit'), engine: L('Phòng động cơ', 'Engine Room'), power: L('Phòng điện', 'Power Room'), lab: L('Phòng thí nghiệm', 'Laboratory'),
  storage: L('Kho', 'Storage'), medical: L('Phòng y tế', 'Medical Room'), comms: L('Phòng liên lạc', 'Communication Room'), crew: L('Phòng phi hành đoàn', 'Crew Room') };
const SPRITE_FOR = { console: 'console', engine_panel: 'engine', power_panel: 'power', lab_analyzer: 'lab', storage: 'storage', heal: 'heal', comms_console: 'comms', pad: 'pad', scan: 'scan',
  'gate_hold.plate': 'plate', 'dual_vault.a': 'console_a', 'dual_vault.b': 'console_b', 'signal_gate.terminal': 'terminal', 'signal_gate.keypad': 'keypad', 'dustra_glyph': 'glyph', 'dustra_pillars.p1': 'pillar', 'dustra_pillars.p2': 'pillar', 'dustra_pillars.p3': 'pillar', 'storm_relays.r1': 'relay', 'storm_relays.r2': 'relay', 'storm_relays.r3': 'relay' };
const THEME = {
  verdant: { sky: 'sky', hills: 'hills', trees: 'trees', ground: 'ground', platform: 'platform', fill: 0x4a3a2e, title: 'VERDANT', titleColor: '#7dffb8', mote: 'glow_green', lake: true },
  dustra: { sky: 'sky_d', hills: 'dunes', trees: 'ruins', ground: 'sand', platform: 'platform_d', fill: 0x8a6a3b, title: 'DUSTRA', titleColor: '#ffd28a', mote: 'glow_warm', lake: false },
};
Object.assign(THEME, THEMES); // the data-driven planets bring their own theme
const GENERIC = { braziers: L('Lư hương', 'Brazier'), mirror_chain: L('Gương tinh thể', 'Crystal mirror'), switch_grid: L('Công tắc', 'Switch'), sequence_pillars: L('Trụ/chuông', 'Pillar'), power_relay: L('Rơ-le', 'Relay'),
  dual_console: L('Bảng điều khiển', 'Console'), hold_switch: L('Bệ áp lực (giữ phím)', 'Pressure plate (hold)'), co_lift: L('Vật nặng (cần 2 người)', 'Heavy object (2 players)') };
const labelOf = (id) => {
  if (LABEL[id]) return tn(LABEL[id]);
  const tg = TARGETS[id]; if (!tg) return id;
  if (tg.kind === 'puzzle') { const g = GENERIC[PUZZLES[tg.puzzleId].type]; return g ? `${tn(g)}${/\d$/.test(tg.part) ? ` ${tg.part.slice(1)}` : ''}` : id; }
  if (tg.kind === 'pad') return tn(L('Bệ hạ cánh (về tàu)', 'Landing pad (back to ship)'));
  if (tg.kind === 'scan') return tn(L('Thiết bị quét được (cần máy quét)', 'Scannable device (scanner)'));
  return id;
};
// Which texture draws a target.
const PUZZLE_SPRITE = { braziers: 'brazier', mirror_chain: 'mirror', switch_grid: 'switch', sequence_pillars: 'pillar', power_relay: 'relay' };
function spriteFor(tg) {
  if (SPRITE_FOR[tg.id]) return SPRITE_FOR[tg.id];
  if (tg.kind === 'puzzle') { const pz = PUZZLES[tg.puzzleId]; if (pz.type === 'dual_console') return tg.part === 'a' ? 'console_a' : 'console_b'; if (pz.type === 'hold_switch') return tg.part === 'plate' ? 'plate' : null; return PUZZLE_SPRITE[pz.type] ?? null; }
  return SPRITE_FOR[tg.kind];
}
const CYCLE_VIS = { sandstorm: { color: 0xd9a05b, alpha: 0.32, tex: 'glow_warm' }, blizzard: { color: 0xe8f4ff, alpha: 0.4, tex: 'glow' }, tide: { color: 0x2f8aff, alpha: 0, tex: null },
  eruption: { color: 0xff5a2a, alpha: 0.26, tex: 'glow_warm' }, blackout: { color: 0x000000, alpha: 0.55, tex: null }, pulse: { color: 0xb57bff, alpha: 0.3, tex: 'glow' } };
const zoneColor = (z) => (z.lava ? [0xff5a1f, 0.38] : z.water ? [0x2f8aff, 0.26] : z.air ? [0xbff4ff, 0.22] : z.tidal ? [0x2f8aff, 0.0] : z.gravity !== undefined ? [0xb57bff, 0.09] : z.warm ? [0xffb46b, 0.12] : z.shelter ? [0x7df3ff, 0.1]
  : z.hazard?.dark ? [0x000000, 0.12] : z.hazard?.oxygenMult ? [0x58ff9a, 0.13] : z.hazard?.temp ? [0xffa05a, 0.13] : null);
// Sprite centre -> physics body centre offset (the body hugs the feet): side view 8px, top-down 17px.
const yOff = (areaId) => (AREAS[areaId]?.view === 'side' ? 8 : 17);

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(ctx) { this.ctx = ctx; this.state = ctx.state; this.net = ctx.net; this.ui = ctx.ui; this.keys = ctx.keys; this.audio = ctx.audio; }

  create() {
    this.down = new Set(); this.objs = []; this.colliders = []; this.pickupSprites = new Map(); this.gateObjs = new Map(); this.puzzleSprites = []; this.remotes = new Map(); this.beaconObjs = [];
    this.coldVeil = this.hotVeil = this.darkVeil = null; this.transitioning = false; this.bannerOwned = false; // the scene object is reused between matches
    this.lastSend = 0; this.lastSent = ''; this.fx = null; this.holding = null; this.areaId = null; this.lastHealth = this.state.stats.health; this.lastMini = 0;
    this.cameras.main.setBackgroundColor('#0b1026');
    const onDown = (e) => this.onKeyDown(e), onUp = (e) => this.onKeyUp(e);
    const onBlur = () => this.down.clear();
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp); window.addEventListener('blur', onBlur);
    this.unsub = this.state.subscribe((k, d) => this.onState(k, d));
    this.scale.on('resize', () => this.fitCamera());
    this.events.once('shutdown', () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur); this.unsub(); });
    this.ensureLocal(); this.buildArea(this.state.area, this.state.spawn);
    this.cameras.main.fadeIn(500);
  }

  // ---- characters --------------------------------------------------------
  ensureCharacter(charId, outfit = 'default') {
    const key = `char_${charId}_${outfit}`;
    if (this.textures.exists(key)) return key;
    const sheet = buildSpriteSheet(charId, outfit), tex = this.textures.addCanvas(key, sheet.canvas);
    sheet.frames.forEach((f) => tex.add(f.name, 0, f.x, f.y, f.w, f.h));
    for (const [anim, def] of Object.entries(sheet.anims)) this.anims.create({ key: `${key}:${anim}`, frames: def.frames.map((n) => ({ key, frame: n })), frameRate: def.frameRate, repeat: def.repeat });
    return key;
  }
  makePlayerSprite(p) {
    const key = this.ensureCharacter(p.character, p.outfit), sp = this.physics.add.sprite(p.x ?? 0, (p.y ?? 0) - 8, key, 'idle_0').setDepth(10);
    const name = this.add.text(0, 0, p.username, { fontFamily: 'sans-serif', fontSize: '12px', color: '#ffffff', stroke: '#0b1026', strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(11);
    const cone = this.add.image(0, 0, 'cone').setOrigin(0, 0.5).setDepth(9).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    return { sp, name, key, cone };
  }
  ensureLocal() {
    const me = this.state.me; this.local = this.makePlayerSprite(me); this.meSprite = this.local.sp;
    this.meSprite.body.setSize(28, 44).setOffset(18, 18); this.meSprite.setCollideWorldBounds(true); this.cameras.main.startFollow(this.meSprite, true, 0.12, 0.12);
  }

  // ---- world building ------------------------------------------------------
  add2(o) { this.objs.push(o); return o; }
  clearArea() {
    this.tweens.killAll(); this.objs.forEach((o) => o.destroy()); this.colliders.forEach((c) => c.destroy()); this.objs = []; this.colliders = [];
    this.pickupSprites.clear(); this.gateObjs.clear(); this.puzzleSprites = []; this.beaconObjs = []; this.parallax = null; this.sky = this.hills = this.trees = null; this.cycleVeil = this.cycleParticles = this.tideRect = null;
  }
  solid(x, y, w, h, visible = false) {
    const r = this.add2(this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, visible ? 1 : 0)); this.physics.add.existing(r, true); this.colliders.push(this.physics.add.collider(this.meSprite, r)); return r;
  }
  fitCamera() {
    const cam = this.cameras.main, a = AREAS[this.areaId]; if (!a) return;
    if (a.view === 'topdown') { cam.stopFollow(); cam.setZoom(Math.min(this.scale.width / a.width, this.scale.height / a.height) * 0.97); cam.centerOn(a.width / 2, a.height / 2); }
    else {
      cam.setZoom(Phaser.Math.Clamp(this.scale.height / 760, 0.7, 1.2)); cam.startFollow(this.meSprite, true, 0.12, 0.12);
      const W = this.scale.width, H = this.scale.height;
      if (this.sky?.active) { this.sky.setDisplaySize(W, H); this.hills.setSize(W, 600).setPosition(0, H - 600); this.trees.setSize(W, 600).setPosition(0, H - 520); }
    }
  }
  buildArea(areaId, pos) {
    this.clearArea(); this.areaId = areaId; const a = AREAS[areaId], cam = this.cameras.main;
    this.physics.world.setBounds(0, 0, a.width, a.height); cam.setBounds(areaId === 'ship' ? -9999 : 0, areaId === 'ship' ? -9999 : 0, areaId === 'ship' ? 20000 : a.width, areaId === 'ship' ? 20000 : a.height);
    this.physics.world.gravity.y = a.view === 'side' ? GRAVITY : 0;
    this.meSprite.body.setAllowGravity(a.view === 'side');
    if (a.view === 'side') this.meSprite.body.setSize(28, 44).setOffset(18, 18); else this.meSprite.body.setSize(26, 26).setOffset(19, 36);
    if (areaId === 'ship') this.buildShip(); else this.buildSide(areaId);
    this.buildTargets(); this.buildPickups(); this.refreshGates(); this.refreshBeacons();
    if (pos) { this.meSprite.setPosition(pos.x, pos.y - yOff(areaId)); this.meSprite.body.reset(this.meSprite.x, this.meSprite.y); }
    this.fitCamera(); this.audio?.playMusic(areaId);
  }
  buildShip() {
    this.add2(this.add.rectangle(640, 360, 1280, 720, 0x161d42)).setDepth(0);
    for (const [name, r] of Object.entries(SHIP_ROOMS)) {
      this.add2(this.add.tileSprite(r.x, r.y, r.w, r.h, 'ship_floor').setOrigin(0)).setDepth(1);
      const g = this.add2(this.add.graphics()).setDepth(2); g.lineStyle(6, 0x5a68b0).strokeRect(r.x, r.y, r.w, r.h);
      this.add2(this.add.text(r.x + 10, r.y + 8, tn(ROOM_NAME[name]), { fontFamily: 'sans-serif', fontSize: '14px', color: '#9aa6e8' })).setDepth(3);
      // walls with a door gap facing the central corridor
      const t = 12, cx = r.x + r.w / 2, top = r.y < 300, gy = top ? r.y + r.h - t : r.y;
      this.solid(r.x, top ? r.y - t : r.y + r.h, r.w, t); this.solid(r.x - t, r.y, t, r.h); this.solid(r.x + r.w, r.y, t, r.h);
      this.solid(r.x, gy, r.w / 2 - 40, t); this.solid(cx + 40, gy, r.w / 2 - 40, t);
    }
      }
  buildSide(areaId) {
    const cam = this.cameras.main, W = this.scale.width, H = this.scale.height, th = THEME[areaId], area = AREAS[areaId];
    this.sky = this.add2(this.add.image(0, 0, th.sky).setOrigin(0).setScrollFactor(0).setDepth(-30)); this.sky.setDisplaySize(W, H);
    this.hills = this.add2(this.add.tileSprite(0, H - 600, W, 600, th.hills).setOrigin(0).setScrollFactor(0).setDepth(-20));
    this.trees = this.add2(this.add.tileSprite(0, H - 520, W, 600, th.trees).setOrigin(0).setScrollFactor(0).setDepth(-10).setAlpha(0.85));
    this.add2(this.add.rectangle(area.width / 2, GROUND_Y + 88, area.width, 176, th.fill)).setDepth(0);
    this.add2(this.add.tileSprite(0, GROUND_Y, area.width, 64, th.ground).setOrigin(0)).setDepth(1);
    this.solid(0, GROUND_Y, area.width, 176);
    for (const p of PLATFORMS.filter((q) => q.area === areaId)) {
      this.add2(this.add.tileSprite(p.x, p.y, p.w, 20, th.platform).setOrigin(0)).setDepth(1);
      const r = this.solid(p.x, p.y, p.w, 20); r.body.checkCollision.down = false; r.body.checkCollision.left = false; r.body.checkCollision.right = false; // one-way
    }
    if (th.lake) this.add2(this.add.image(1100, 1034, 'lake').setDepth(1).setAlpha(0.9));
    for (const z of Object.values(ZONES).filter((q) => q.area === areaId)) {
      const style = zoneColor(z); if (!style) continue;
      const r = this.add2(this.add.rectangle(z.x + z.w / 2, z.y + z.h / 2, z.w, z.h, style[0], style[1])).setDepth(5);
      if (z.lava) this.tweens.add({ targets: r, alpha: { from: 0.5, to: 1 }, yoyo: true, repeat: -1, duration: 900 });
      if (z.tidal) this.tideRect = r;
      if (z.shelter && z.warm) this.add2(this.add.image(z.x + z.w / 2, GROUND_Y, 'm_brazier').setOrigin(0.5, 1).setDisplaySize(96, 96).setDepth(3));
      else if (z.shelter) this.add2(this.add.image(z.x + z.w / 2, GROUND_Y, 'm_shelter').setOrigin(0.5, 1).setDisplaySize(160, 160).setDepth(3));
      if (z.shelter) continue;
      const tex = z.lava ? 'glow_warm' : z.air || z.water ? 'glow' : z.hazard?.oxygenMult ? 'glow_green' : z.hazard?.temp ? 'glow_warm' : null;
      if (tex) try { this.add2(this.add.particles(0, 0, tex, { x: { min: z.x, max: z.x + z.w }, y: { min: z.y + 80, max: z.y + z.h }, lifespan: 3000, speedY: { min: -40, max: -15 }, scale: { start: 0.2, end: 0 }, alpha: { start: 0.55, end: 0 }, frequency: 140, blendMode: 'ADD' })).setDepth(6); } catch { /* particles are cosmetic */ }
    }
    try { this.add2(this.add.particles(0, 0, th.mote, { x: { min: 0, max: area.width }, y: { min: 650, max: 1050 }, lifespan: 5000, speedX: { min: -8, max: 8 }, speedY: { min: -14, max: -3 }, scale: { start: 0.12, end: 0 }, alpha: { start: 0.55, end: 0 }, frequency: 90, blendMode: 'ADD' })).setDepth(6); } catch { /* cosmetic */ }
    this.add2(this.add.text(120, 930, th.title, { fontFamily: 'sans-serif', fontSize: '28px', color: th.titleColor, stroke: '#0b1026', strokeThickness: 5 })).setDepth(2);
    this.parallax = () => { this.hills.tilePositionX = cam.scrollX * 0.2; this.hills.tilePositionY = cam.scrollY * 0.05; this.trees.tilePositionX = cam.scrollX * 0.45; this.trees.tilePositionY = cam.scrollY * 0.05; };
    for (const g of GATES.filter((q) => q.area === areaId)) {
      const crate = g.puzzleId === 'crate_lift';
      const spr = this.add2(this.add.image(g.x + g.w / 2, g.y + g.h, crate ? 'm_crate' : 'm_door').setOrigin(0.5, 1).setDepth(4)); if (!crate) spr.setDisplaySize(40, g.h); else spr.setDisplaySize(48, 48);
      const body = this.solid(g.x, g.y, g.w, g.h); this.gateObjs.set(g.puzzleId, { spr, body, open: false });
    }
    if (CYCLES[areaId]) this.buildCycle(areaId);
  }
  // Environmental cycle visuals (sandstorm, blizzard, tide, eruption, blackout, pulse): a screen veil plus fast particles.
  buildCycle(areaId) {
    const W = this.scale.width, H = this.scale.height, vis = CYCLE_VIS[CYCLES[areaId].kind];
    this.cycleVeil = this.add2(this.add.rectangle(0, 0, W * 3, H * 3, vis.color, 0).setOrigin(0).setScrollFactor(0).setDepth(40));
    if (vis.tex) try { this.cycleParticles = this.add2(this.add.particles(0, 0, vis.tex, { x: { min: -100, max: W }, y: { min: 0, max: H }, lifespan: 900, speedX: { min: -900, max: -600 }, speedY: { min: 40, max: 120 }, scale: { start: 0.18, end: 0.05 }, alpha: { start: 0.5, end: 0 }, frequency: 12, quantity: 3, emitting: false })).setScrollFactor(0).setDepth(41); } catch { this.cycleParticles = null; }
  }
  updateCycle(dt) {
    const cv = this.state.cycleView(), kind = CYCLES[this.areaId]?.kind, vis = kind && CYCLE_VIS[kind], active = !!cv?.active && !!vis;
    if (this.cycleVeil) this.cycleVeil.alpha += ((active ? vis.alpha : 0) - this.cycleVeil.alpha) * Math.min(1, dt * 3);
    if (this.cycleParticles) this.cycleParticles.emitting = active;
    if (this.tideRect) this.tideRect.setFillStyle(0x2f8aff, active ? 0.45 : 0.0);
    const text = cv && kind ? (cv.active ? `${t(`cycle.${kind}.now`)} (${cv.sec}s)` : cv.soon ? `${t(`cycle.${kind}.soon`)}: ${cv.sec}s` : null) : null;
    if (text) { this.ui.setBanner(text); this.bannerOwned = true; } else if (this.bannerOwned) { this.ui.setBanner(null); this.bannerOwned = false; } // never clobber other banners (e.g. connection lost)
  }
  zonesHere(x, y) { const p = { x, y }; return Object.values(ZONES).filter((z) => z.area === this.areaId && inRect(p, z)); }
  // Screen-space atmosphere: cold / heat / darkness veils driven by the player's stats and location.
  updateAtmosphere(dt, c) {
    if (!this.coldVeil) {
      const W = this.scale.width, H = this.scale.height, mkv = (col, d) => this.add.rectangle(0, 0, W * 3, H * 3, col, 0).setOrigin(0).setScrollFactor(0).setDepth(d);
      this.coldVeil = mkv(0x9fd8ff, 39); this.hotVeil = mkv(0xff4a2a, 39); this.darkVeil = mkv(0x000000, 38);
    }
    const temp = this.state.stats.temperature, zones = this.zonesHere(c.x, c.y), dark = zones.some((z) => z.hazard?.dark), k = Math.min(1, dt * 4);
    const target = (veil, v) => { veil.alpha += (v - veil.alpha) * k; };
    target(this.coldVeil, temp <= 5 ? Math.min(0.4, (5 - temp) / 40) : 0); target(this.hotVeil, temp >= 38 ? Math.min(0.28, (temp - 38) / 30) : 0);
    target(this.darkVeil, dark ? (this.state.me.flashlightOn ? 0.35 : 0.72) : 0);
    return zones;
  }
  buildTargets() {
    for (const tg of Object.values(TARGETS)) {
      if (tg.area !== this.areaId || tg.part === 'door' || tg.part === 'crate') continue;
      const spriteKey = spriteFor(tg); if (!spriteKey) continue;
      const side = AREAS[this.areaId].view === 'side';
      const s = this.add2(this.add.image(tg.x, side ? GROUND_Y : tg.y + 24, `m_${spriteKey}`).setOrigin(0.5, side ? 1 : 0.5).setDepth(3));
      if (tg.kind === 'puzzle') this.puzzleSprites.push({ puzzleId: tg.puzzleId, part: tg.part, type: PUZZLES[tg.puzzleId].type, s });
      if (side) this.add2(this.add.text(tg.x, GROUND_Y - 78, labelOf(tg.id).split(' (')[0], { fontFamily: 'sans-serif', fontSize: '11px', color: '#cfe', stroke: '#0b1026', strokeThickness: 3 }).setOrigin(0.5)).setDepth(4);
    }
  }
  buildPickups() {
    for (const d of Object.values(PICKUPS)) {
      if (d.area !== this.areaId || this.state.taken.has(d.id) || this.pickupSprites.has(d.id)) continue;
      const glow = this.add.image(d.x, d.y, 'glow_warm').setDepth(3).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7), icon = this.add.image(d.x, d.y, `item_${d.item}`).setDepth(4).setScale(0.9);
      this.tweens.add({ targets: [glow, icon], y: d.y - 6, yoyo: true, repeat: -1, duration: 900 + (d.x % 300), ease: 'Sine.easeInOut' });
      this.objs.push(glow, icon); this.pickupSprites.set(d.id, { glow, icon, def: d });
    }
    this.refreshGates();
  }
  refreshGates() {
    for (const [pid, g] of this.gateObjs) {
      const open = this.state.isSolved(pid);
      if (open && !g.open) { g.open = true; g.body.body.enable = false; this.tweens.add({ targets: g.spr, alpha: 0, y: g.spr.y - 20, duration: 600 }); }
    }
    for (const [id, p] of this.pickupSprites) { const locked = p.def.gatedBy && !this.state.isSolved(p.def.gatedBy); p.icon.setAlpha(locked ? 0.3 : 1); p.glow.setAlpha(locked ? 0.1 : 0.7); }
  }
  refreshBeacons() {
    this.beaconObjs.forEach((o) => o.destroy()); this.beaconObjs = [];
    for (const b of this.state.beacons) if (b.area === this.areaId) {
      const g = this.add.image(b.x, b.y, 'glow').setTint(0xff5b8a).setDepth(5).setBlendMode(Phaser.BlendModes.ADD); this.tweens.add({ targets: g, scale: { from: 0.8, to: 1.8 }, alpha: { from: 1, to: 0.2 }, repeat: -1, duration: 1100 }); this.beaconObjs.push(g);
    }
  }

  // ---- state events ---------------------------------------------------------------
  onState(kind, d) {
    switch (kind) {
      case 'item:picked': { const p = this.pickupSprites.get(d.entityId); if (p) { this.pop(p.def.x, p.def.y); p.glow.destroy(); p.icon.destroy(); this.pickupSprites.delete(d.entityId); } break; }
      case 'item:respawned': this.buildPickups(); break;
      case 'puzzle:update': case 'puzzle:solved': this.refreshGates(); if (kind === 'puzzle:solved') this.fx = { anim: 'celebrate', until: this.time.now + 1200 }; break;
      case 'scan:result': this.ring(this.meSprite.x, this.meSprite.y, 0x7df3ff); this.audio?.sfx('scan'); break;
      case 'beacon:placed': this.refreshBeacons(); this.audio?.sfx('interact'); break;
      case 'quest:completed': this.fx = { anim: 'celebrate', until: this.time.now + 1500 }; break;
      case 'player:teleport': case 'player:respawn': this.moveToServerPos(true); break;
      case 'game:correct': this.moveToServerPos(false); break;
      case 'load': this.rebuildAll(); break;
      case 'stats:update': if (d.health < this.lastHealth - 0.5) { this.cameras.main.shake(180, 0.004); this.audio?.sfx('hurt'); } this.lastHealth = d.health; break;
      case 'game:victory': case 'game:over': this.fx = { anim: 'celebrate', until: this.time.now + 4000 }; break;
      default: break;
    }
  }
  moveToServerPos(fade) {
    const me = this.state.me, target = { area: me.area, x: me.x, y: me.y };
    const apply = () => {
      if (target.area !== this.areaId) this.buildArea(target.area, target);
      else { this.meSprite.setPosition(target.x, target.y - yOff(this.areaId)); this.meSprite.body.reset(this.meSprite.x, this.meSprite.y); }
      this.transitioning = false;
    };
    if (fade && target.area !== this.areaId) { const c = this.cameras.main; this.transitioning = true; c.fadeOut(250); c.once('camerafadeoutcomplete', () => { apply(); c.fadeIn(350); }); } else apply();
  }
  rebuildAll() { // after a reconnect the server sends a fresh snapshot
    for (const r of this.remotes.values()) { r.sp.destroy(); r.name.destroy(); r.cone.destroy(); } this.remotes.clear();
    const me = this.state.me; this.areaId = null; this.transitioning = false; this.lastHealth = this.state.stats.health; this.buildArea(this.state.area, { x: me.x, y: me.y });
  }

  // ---- input ----------------------------------------------------------------------
  onKeyDown(e) {
    const ui = this.ui, k = this.keys, code = e.code;
    if (ui.typing) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(code) || Object.values(k.map).includes(code)) e.preventDefault();
    if (e.repeat) return;
    if (k.matches('pause', code)) return ui.modal ? ui.closeModal() : ui.openModal('pause');
    if (!ui.modal && k.matches('chat', code)) { e.preventDefault(); return ui.openChat(); }
    const switchable = !ui.modal || ['inventory', 'map', 'quests'].includes(ui.modal);
    for (const [action, modal] of [['inventory', 'inventory'], ['map', 'map'], ['quests', 'quests']]) if (k.matches(action, code) && switchable) return ui.openModal(modal);
    if (ui.modal) return;
    this.down.add(code);
    if (k.matches('interact', code)) this.doInteract();
    else if (k.matches('skill', code)) this.doSkill();
    else if (k.matches('tool', code)) this.doTool();
    else if (k.matches('jump', code) && AREAS[this.areaId].view === 'side' && (this.meSprite.body.blocked.down || this.meSprite.body.touching.down)) { this.meSprite.setVelocityY(-JUMP_V); this.audio?.sfx('jump'); }
    else for (let i = 1; i <= 4; i++) if (k.matches(`slot${i}`, code)) this.state.select(i - 1);
  }
  onKeyUp(e) {
    this.down.delete(e.code);
    if (this.keys.matches('interact', e.code) && this.holding) { const id = this.holding; this.holding = null; this.net.call('game:interact', { targetId: id, held: false }); }
  }
  held(action) { return !this.ui.modal && !this.ui.typing && this.down.has(this.keys.get(action)); }

  nearest() {
    const me = { x: this.meSprite.body.center.x, y: this.meSprite.body.center.y, area: this.areaId };
    let best = null, bd = Infinity;
    for (const [id, p] of this.pickupSprites) { const d = dist(me, p.def); if (d <= PICKUP_RANGE && d < bd) { bd = d; best = { kind: 'pickup', id, def: p.def }; } }
    if (best) return best;
    for (const tg of Object.values(TARGETS)) { if (tg.area !== this.areaId || (tg.kind === 'puzzle' && this.state.isSolved(tg.puzzleId))) continue; const d = dist(me, tg); if (d <= INTERACT_RANGE && d < bd) { bd = d; best = { kind: 'target', id: tg.id, def: tg }; } }
    return best;
  }
  async doInteract() {
    const n = this.nearest(); if (!n) return;
    this.fx = { anim: 'interact', until: this.time.now + 350 };
    if (n.kind === 'pickup') { const r = await this.net.call('game:pickup', { entityId: n.id }); if (!r.ok) return this.ui.error(r.error); this.audio?.sfx('pickup'); return this.floatText(n.def.x, n.def.y - 20, `+${r.qty} ${tn(ITEMS[r.item].name)}`); }
    const tg = n.def;
    if (tg.id === 'storage_locker') return this.ui.openModal('locker');
    if (tg.part === 'keypad') return this.ui.openModal('keypad');
    if (tg.kind === 'pad') { const r = await this.net.call('game:travel', { to: 'ship' }); return r.ok ? null : this.ui.error(r.error); }
    if (tg.part === 'plate') this.holding = tg.id;
    const r = await this.net.call('game:interact', { targetId: tg.id, held: tg.part === 'plate' ? true : undefined });
    if (!r.ok) { if (tg.part === 'plate') this.holding = null; return this.ui.error(r.error); }
    this.audio?.sfx('interact'); this.beam(tg);
    for (const d of r.delivered ?? []) this.floatText(this.meSprite.x, this.meSprite.y - 50, `→ ${tn(ITEMS[d.item].name)} ×${d.qty}`);
    if (r.missingTool) this.ui.error('NEED_TOOL');
    if (tg.id === 'cockpit_console') this.ui.openModal('map');
  }
  async doSkill() { this.fx = { anim: 'use-tool', until: this.time.now + 400 }; const r = await this.net.call('game:skill'); if (!r.ok) this.ui.error(r.error); else this.audio?.sfx('interact'); }
  async doTool() { const id = this.state.selectedItem(); if (!id) return; this.fx = { anim: 'use-tool', until: this.time.now + 400 }; const r = await this.net.call('game:use', { itemId: id }); if (!r.ok) this.ui.error(r.error); else this.audio?.sfx('interact'); }

  // ---- effects ---------------------------------------------------------------------
  floatText(x, y, text) { const tx = this.add.text(x, y, text, { fontFamily: 'sans-serif', fontSize: '14px', color: '#ffe9a8', stroke: '#0b1026', strokeThickness: 4 }).setOrigin(0.5).setDepth(30); this.tweens.add({ targets: tx, y: y - 40, alpha: 0, duration: 1200, onComplete: () => tx.destroy() }); }
  pop(x, y) { const g = this.add.image(x, y, 'glow_warm').setBlendMode(Phaser.BlendModes.ADD).setDepth(20); this.tweens.add({ targets: g, scale: 2.5, alpha: 0, duration: 400, onComplete: () => g.destroy() }); }
  ring(x, y, color) { const c = this.add.circle(x, y, 20).setStrokeStyle(3, color).setDepth(25); this.tweens.add({ targets: c, scale: 14, alpha: 0, duration: 900, onComplete: () => c.destroy() }); }
  beam(tg) { const g = this.add.graphics().setDepth(25); g.lineStyle(3, 0x7df3ff, 0.9).lineBetween(this.meSprite.x, this.meSprite.y - 10, tg.x, tg.y - (AREAS[this.areaId].view === 'side' ? 24 : 0)); this.tweens.add({ targets: g, alpha: 0, duration: 250, onComplete: () => g.destroy() }); }

  // ---- frame loop ---------------------------------------------------------------------
  update(time, delta) {
    if (!this.meSprite || !this.state.me || this.transitioning) return;
    const body = this.meSprite.body, side = AREAS[this.areaId].view === 'side', dt = delta / 1000;
    let dx = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0), dy = side ? 0 : (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    const zones = this.updateAtmosphere(dt, body.center), inWater = zones.some((z) => z.water), grav = zones.find((z) => z.gravity !== undefined)?.gravity;
    if (side) {
      const slip = PLANETS[this.areaId]?.physics?.ice, speed = inWater ? SPEED_SIDE * 0.7 : SPEED_SIDE;
      body.setVelocityX(Phaser.Math.Linear(body.velocity.x, dx * speed, 1 - Math.exp(-(slip ? 2.2 : 14) * dt))); if (dx === 0 && !slip && Math.abs(body.velocity.x) < 8) body.setVelocityX(0);
      body.setGravityY(inWater ? -GRAVITY * 0.72 : grav !== undefined ? GRAVITY * (grav - 1) : 0); // water floats you, the OMEGA anomaly thins gravity
      if (inWater && this.held('jump')) body.setVelocityY(Math.max(body.velocity.y - 900 * dt, -190)); // swim up
      if (inWater) body.setVelocityY(Phaser.Math.Clamp(body.velocity.y, -190, 160));
    }
    else { const len = Math.hypot(dx, dy) || 1; body.setVelocity((dx / len) * SPEED_SHIP * (dx || dy ? 1 : 0), (dy / len) * SPEED_SHIP * (dx || dy ? 1 : 0)); }
    if (dx) this.facing = dx; this.facing ??= 1; this.meSprite.setFlipX(this.facing < 0);
    let anim = 'idle';
    if (side && !(body.blocked.down || body.touching.down)) anim = body.velocity.y < 0 ? 'jump' : 'fall';
    else if (Math.hypot(body.velocity.x, body.velocity.y) > 150) anim = 'run'; else if (Math.hypot(body.velocity.x, body.velocity.y) > 10) anim = 'walk';
    if (this.fx && time < this.fx.until && anim === 'idle') anim = this.fx.anim; else if (this.fx && time >= this.fx.until) this.fx = null;
    this.meSprite.anims.play(`${this.local.key}:${anim}`, true);
    this.local.name.setPosition(this.meSprite.x, this.meSprite.y - 40);
    const fl = this.state.me.flashlightOn; this.local.cone.setVisible(!!fl).setPosition(this.meSprite.x, this.meSprite.y - 16).setScale(this.facing < 0 ? -1 : 1, 1);

    // local position is authoritative on the client side; the server validates speed and bounds
    const c = body.center, me = this.state.me; me.x = c.x; me.y = c.y;
    if (time - this.lastSend > 50) {
      const msg = { x: Math.round(c.x), y: Math.round(c.y), vx: Math.round(body.velocity.x), vy: Math.round(body.velocity.y), anim, facing: this.facing };
      const sig = `${msg.x},${msg.y},${msg.vx},${msg.vy},${msg.anim},${msg.facing}`;
      if (sig !== this.lastSent || time - this.lastSend > 500) { this.net.send('game:move', msg); this.lastSent = sig; this.lastSend = time; }
    }
    this.updateRemotes(dt); this.parallax?.(); this.updateCycle(dt);
    for (const ps of this.puzzleSprites) {
      const v = this.state.puzzles.get(ps.puzzleId), solved = !!v?.solved, idx = Number(ps.part.slice(1)), on = 0x9dffb8;
      if (ps.type === 'power_relay' || ps.type === 'braziers') ps.s.setTint(solved || (v?.relays?.[ps.part] ?? 0) > 0 ? on : 0xffffff);
      else if (ps.type === 'sequence_pillars') ps.s.setTint(solved || v?.done?.includes(idx) ? on : v?.wrong ? 0xff7b7b : 0xffffff);
      else if (ps.type === 'switch_grid') ps.s.setTint(solved || v?.lights?.[idx - 1] ? on : 0xffffff);
      else if (ps.type === 'mirror_chain') { ps.s.setAngle((v?.angles?.[idx - 1] ?? 0) * 30); ps.s.setTint(solved ? on : v && v.correct === v.total - 1 ? 0xffe9a8 : 0xffffff); }
    }
    const n = this.nearest(); this.ui.setPrompt(n ? `[${this.keys.label('interact')}] ${n.kind === 'pickup' ? `${tn(ITEMS[n.def.item].name)} ×${n.def.qty}${n.def.gatedBy && !this.state.isSolved(n.def.gatedBy) ? ' 🔒' : ''}` : labelOf(n.id)}` : null);
    if (time - this.lastMini > 120) { this.lastMini = time; this.ui.drawMinimap(); }
  }
  updateRemotes(dt) {
    this.state.interpolate(dt);
    for (const p of this.state.teammates()) {
      let r = this.remotes.get(p.userId);
      if (!r) { r = this.makePlayerSprite(p); r.sp.body.setAllowGravity(false); r.sp.body.enable = false; this.remotes.set(p.userId, r); }
      const here = p.area === this.areaId; r.sp.setVisible(here); r.name.setVisible(here); if (!here) { r.cone.setVisible(false); continue; }
      r.sp.setPosition(p.x, (p.y ?? 0) - yOff(this.areaId)).setFlipX(p.facing < 0).setAlpha(p.connected === false ? 0.35 : 1);
      r.sp.anims.play(`${r.key}:${['idle', 'walk', 'run', 'jump', 'fall', 'interact', 'use-tool', 'celebrate'].includes(p.anim) ? p.anim : 'idle'}`, true);
      r.name.setPosition(r.sp.x, r.sp.y - 40); r.cone.setVisible(!!p.flashlightOn).setPosition(r.sp.x, r.sp.y - 16).setScale(p.facing < 0 ? -1 : 1, 1);
    }
    for (const [id, r] of this.remotes) if (!this.state.players.has(id)) { r.sp.destroy(); r.name.destroy(); r.cone.destroy(); this.remotes.delete(id); }
  }
}
