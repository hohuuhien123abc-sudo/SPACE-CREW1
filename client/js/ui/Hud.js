import { h, fill } from './dom.js';
import { settingsPanel } from './SettingsPanel.js';
import { t, tn, errText, onLang } from '../systems/i18n.js';
import { ITEMS, RECIPES } from '../../../shared/items.js';
import { CHARACTERS } from '../../../shared/characters.js';
import { QUEST_MAP, QUESTS } from '../../../shared/quests.js';
import { ACHIEVEMENTS } from '../../../shared/achievements.js';
import { AREAS, TARGETS, SHIP_ROOMS, ZONES, PLANETS } from '../../../shared/world.js';
import { itemIcon } from '../characters/TextureFactory.js';
import { Keybinds } from '../systems/Keybinds.js';

const PLANET_COLOR = { verdant: '#35db8c', dustra: '#d9a05b', frost: '#9fd8ff', crystal: '#b57bff', aquaria: '#3a8cff', ignis: '#ff6a3d', nexus: '#8d96b8', omega: '#6b3fa0' };
const SYMBOLS = ['▲', '●', '■', '◆'];
const icon = (id, size = 36) => { const c = itemIcon(id, size); return c; };

export class UI {
  constructor({ state, keys, settings, audio, actions, root = document.body }) {
    Object.assign(this, { state, keys, settings, audio, actions });
    this.modalName = null; this.modalEl = null; this.entry = [];
    this.hud = h('div', { id: 'hud' }); root.append(this.hud);
    this.statsBox = h('div', { class: 'box stats' }); this.teamBox = h('div', { class: 'box team' }); this.questBox = h('div', { class: 'box quests' });
    this.mini = h('canvas', { width: 176, height: 100 }); this.miniBox = h('div', { class: 'box mini' }, this.mini);
    this.hotbar = h('div', { class: 'box hotbar' }); this.toasts = h('div', { class: 'box toasts' }); this.prompt = h('div', { class: 'box prompt' }); this.banner = h('div', { class: 'box banner' });
    this.chatLog = h('div', { class: 'log' });
    this.chatInput = h('input', { maxlength: 200, 'data-k': 'chat' });
    this.chatBox = h('div', { class: 'box chat' }, this.chatLog, this.chatInput);
    this.hud.append(this.statsBox, this.teamBox, this.questBox, this.miniBox, this.hotbar, this.toasts, this.prompt, this.banner, this.chatBox);
    this.unsub = state.subscribe((kind, data) => this.onState(kind, data));
    this.offLang = onLang(() => { this.refresh(); if (this.modalName) this.renderModal(); });
    this.chatInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { const text = this.chatInput.value.trim(); if (text) this.actions.chat(text); this.closeChat(); }
      else if (e.key === 'Escape') this.closeChat();
    });
    this.refresh();
  }
  destroy() { this.unsub(); this.offLang(); this.closeModal(); this.hud.remove(); }

  // ---- state -> UI -------------------------------------------------------
  onState(kind, data) {
    if (kind === 'toast') return this.toastKey(data.level, data.key);
    if (kind === 'game:victory' || kind === 'game:over') return this.openModal('results');
    if (kind === 'puzzle:code' && this.modalName === 'keypad') this.renderModal();
    if (kind === 'puzzle:update' && data.wrong) { this.audio?.sfx('error'); this.toast('warn', '✖'); }
    if (kind === 'puzzle:solved' && this.modalName === 'keypad') this.closeModal();
    if (kind === 'storage:update' && this.modalName === 'locker') this.renderModal();
    this.refresh();
    if (this.modalName && ['inventory', 'quests', 'map'].includes(this.modalName)) this.renderModal();
  }
  toastKey(level, key) {
    let text = key, sfx = null;
    if (key.startsWith('quest:done:')) { text = `${t('toast.questDone')}: ${tn(QUEST_MAP[key.slice(11)]?.name)}`; sfx = 'quest'; }
    else if (key.startsWith('quest:new:')) { text = `${t('toast.questNew')}: ${tn(QUEST_MAP[key.slice(10)]?.name)}`; }
    else if (key === 'puzzle') { text = t('toast.puzzle'); sfx = 'puzzle'; }
    else if (key.startsWith('code:')) { const c = this.state.codes.get(key.slice(5)); text = `${t('toast.code')}: ${c ? c.code.map((v) => (c.id === 'signal_gate' ? SYMBOLS[v] : v)).join(' → ') : ''}`; sfx = 'scan'; }
    else if (key.startsWith('warn.')) { text = t(key); sfx = 'warning'; }
    else if (key.startsWith('ach:')) { text = `${t('toast.achievement')}: ${tn(ACHIEVEMENTS[key.slice(4)]?.name)}`; sfx = 'levelup'; }
    else if (key.startsWith('sector:')) { text = `${t('toast.sector')} ${key.slice(7)}!`; sfx = 'quest'; }
    else if (key.startsWith('level:')) { text = `${t('toast.level')} ${key.slice(6)}!`; sfx = 'levelup'; }
    if (sfx) this.audio?.sfx(sfx);
    this.toast(level, text);
  }
  toast(level, text, ms = 3500) {
    const el = h('div', { class: `toast ${level}` }, text); this.toasts.append(el);
    while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
    setTimeout(() => el.remove(), ms);
  }
  error(code) { this.audio?.sfx('error'); this.toast('err', errText(code), 2200); }
  setPrompt(text) { this.prompt.style.display = text ? 'block' : 'none'; if (text !== this.promptText) { this.promptText = text; this.prompt.textContent = text ?? ''; } }
  setBanner(text) { this.banner.style.display = text ? 'block' : 'none'; this.banner.textContent = text ?? ''; }
  chatLine(m) {
    this.chatLog.append(h('div', {}, `${m.username}: ${m.text}`));
    while (this.chatLog.children.length > 6) this.chatLog.firstChild.remove();
    setTimeout(() => this.chatLog.firstChild?.remove(), 12000);
  }
  openChat() { this.chatBox.classList.add('typing'); this.chatInput.value = ''; this.chatInput.focus(); }
  closeChat() { this.chatBox.classList.remove('typing'); this.chatInput.blur(); this.chatInput.value = ''; }
  get typing() { return this.chatBox.classList.contains('typing'); }

  refresh() {
    const s = this.state, st = s.stats, bar = (cls, label, v) => h('div', { class: `bar ${cls}${v < 30 ? ' low' : ''}`, 'data-bar': cls }, h('i', { style: { width: `${Math.max(0, Math.min(100, v))}%` } }), h('span', {}, `${label} ${Math.round(v)}`));
    fill(this.statsBox, bar('health', t('hud.health'), st.health), bar('oxygen', t('hud.oxygen'), st.oxygen), bar('energy', t('hud.energy'), st.energy),
      h('div', { 'data-k': 'temp' }, `${t('hud.temp')}: ${Math.round(st.temperature)}°C`), h('div', { 'data-k': 'ship', class: 'muted' }, `${t('hud.ship')}: ${Math.round(s.ship.integrity)}% · ⛽ ${s.ship.fuel} · ⚡ ${s.ship.power}`));
    fill(this.teamBox, h('b', {}, t('hud.team')), s.teammates().map((p) => h('div', { class: `mate${p.connected === false ? ' off' : ''}` }, `${p.username} (${CHARACTERS[p.character]?.name})`, h('span', {}, p.connected === false ? '✖' : `❤ ${Math.round(p.health ?? 100)}`))));
    const active = s.questsByStatus('active').slice(0, 3);
    fill(this.questBox, h('b', {}, t('hud.quest')), active.length ? active.map((q) => h('div', { class: 'q' }, h('b', {}, tn(q.def.name)),
      q.def.objectives.map((o, i) => h('div', { class: q.progress[i] >= o.count ? 'done' : '' }, `${tn(o.text)} ${q.progress[i]}/${o.count}`)))) : h('div', { class: 'muted' }, t('hud.noQuest')));
    fill(this.hotbar, [0, 1, 2, 3].map((i) => { const it = s.item(i); return h('div', { class: `slot${s.selected === i ? ' sel' : ''}`, 'data-slot': i }, h('b', {}, i + 1), it && icon(it.id, 34), it && it.qty > 1 && h('u', {}, it.qty)); }));
  }
  drawMinimap() {
    const c = this.mini.getContext('2d'), s = this.state, area = AREAS[s.area], W = this.mini.width, H = this.mini.height, k = Math.min(W / area.width, H / area.height);
    c.clearRect(0, 0, W, H); c.fillStyle = '#0e1432'; c.fillRect(0, 0, W, H);
    const X = (x) => x * k, Y = (y) => y * k;
    if (s.area === 'ship') { c.strokeStyle = '#3b4575'; for (const r of Object.values(SHIP_ROOMS)) c.strokeRect(X(r.x), Y(r.y), r.w * k, r.h * k); }
    else { c.fillStyle = '#1f6a4a'; c.fillRect(0, Y(1024), W, H - Y(1024)); for (const z of Object.values(ZONES)) if (z.area === s.area) { c.fillStyle = z.hazard ? '#ff8a3d55' : '#5cc8ff33'; c.fillRect(X(z.x), Y(z.y), z.w * k, z.h * k); } }
    for (const tg of Object.values(TARGETS)) if (tg.area === s.area && (tg.kind !== 'puzzle' || !s.isSolved(tg.puzzleId))) { c.fillStyle = '#8e98c9'; c.fillRect(X(tg.x) - 1, Y(tg.y) - 1, 3, 3); }
    c.fillStyle = '#ffd84d'; for (const f of s.revealed) if (f.kind === 'pickup' && !s.taken.has(f.id)) c.fillRect(X(f.x) - 2, Y(f.y) - 2, 4, 4);
    c.fillStyle = '#ff5b8a'; for (const b of s.beacons) if (b.area === s.area) { c.beginPath(); c.arc(X(b.x), Y(b.y), 3, 0, 7); c.fill(); }
    if (s.nav?.landingPad && s.area === s.nav.landingPad.area) { c.strokeStyle = '#7df3ff'; c.strokeRect(X(s.nav.landingPad.x) - 3, Y(s.nav.landingPad.y) - 3, 6, 6); }
    for (const p of s.players.values()) if (p.area === s.area) {
      c.fillStyle = CHARACTERS[p.character]?.color ?? '#fff'; c.beginPath(); c.arc(X(p.x ?? 0), Y(p.y ?? 0), p.userId === s.myId ? 4 : 3, 0, 7); c.fill();
      if (p.userId === s.myId) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    }
  }

  // ---- modals ----------------------------------------------------------------
  get modal() { return this.modalName; }
  openModal(name, data = null) {
    if (this.modalName === name) return this.closeModal();
    this.closeModal(); this.modalName = name; this.modalData = data; this.entry = []; this.renderModal(); this.audio?.sfx('click');
  }
  closeModal() { if (!this.modalName) return false; this.modalEl?.firstChild?.destroy?.(); this.modalEl?.remove(); this.modalEl = null; this.modalName = null; this.actions.modalClosed?.(); return true; }
  renderModal() {
    const body = ({ inventory: () => this.invPanel(), quests: () => this.questPanel(), map: () => this.mapPanel(), pause: () => this.pausePanel(), settings: () => this.settingsPanel(),
      keypad: () => this.keypadPanel(), locker: () => this.lockerPanel(), results: () => this.resultsPanel() })[this.modalName]();
    if (!this.modalEl) { this.modalEl = h('div', { class: 'modal', 'data-modal': this.modalName }); document.body.append(this.modalEl); }
    this.modalEl.setAttribute('data-modal', this.modalName); this.modalEl.firstChild?.destroy?.(); this.modalEl.replaceChildren(body);
  }
  closeBtn() { return h('button', { 'data-k': 'close', onclick: () => this.closeModal() }, t('common.close')); }

  invPanel() {
    const s = this.state, onShip = s.area === 'ship';
    const cells = Array.from({ length: 12 }, (_, i) => { const it = s.item(i), def = it && ITEMS[it.id];
      return h('div', { class: `slot${i === s.selected ? ' sel' : ''}`, 'data-inv': i, title: def ? tn(def.name) : t('inv.empty'),
        onclick: () => { if (i < 4) s.select(i); if (it && def.kind !== 'resource') this.actions.use(it.id); } }, it && icon(it.id, 40), it && it.qty > 1 && h('u', {}, it.qty)); });
    const recipes = Object.values(RECIPES).map((r) => { const can = onShip && Object.entries(r.needs).every(([id, n]) => s.count(id) >= n);
      return h('button', { 'data-craft': r.id, disabled: !can, onclick: () => this.actions.craft(r.id) }, `${Object.entries(r.gives).map(([id, n]) => `${tn(ITEMS[id].name)} ×${n}`)} ← ${Object.entries(r.needs).map(([id, n]) => `${tn(ITEMS[id].name)} ×${n}`).join(' + ')}`); });
    return h('div', { class: 'panel' }, h('h2', {}, `${t('inv.title')} (12 ${t('inv.slots')})`), h('div', { class: 'grid' }, cells), h('h2', {}, t('inv.craft')), h('div', {}, recipes), this.closeBtn());
  }
  questPanel() {
    const s = this.state, section = (status, title) => { const list = s.questsByStatus(status); return list.length ? [h('h2', {}, `${title} (${list.length})`), list.map((q) => h('div', { class: 'q', 'data-quest': q.id }, h('b', {}, tn(q.def.name)), ` — ${q.def.type}${q.def.optional ? ` · ${t('quest.optional')}` : ''}`,
      status !== 'locked' && h('div', {}, tn(q.def.desc)), status !== 'locked' && q.def.objectives.map((o, i) => h('div', { class: q.progress[i] >= o.count ? 'done' : '' }, `• ${tn(o.text)} ${q.progress[i]}/${o.count}`)),
      status !== 'locked' && h('div', {}, `EXP +${q.def.rewards.exp}`)))] : []; };
    return h('div', { class: 'panel' }, h('h2', {}, t('quest.title')), section('active', t('quest.active')), section('completed', t('quest.done')), section('locked', t('quest.locked')), this.closeBtn());
  }
  mapPanel() {
    const s = this.state, story = s.mode === 'story', done = (id) => s.quests.find((q) => q.id === id)?.status === 'completed', booted = !story || done('main_boot');
    return h('div', { class: 'panel' }, h('h2', {}, t('map.title')), Object.values(PLANETS).map((pl) => {
      const name = pl.id.toUpperCase(), locked = story && !pl.requires.every(done);
      return h('div', { class: 'planet', 'data-planet': name }, h('i', { style: { background: PLANET_COLOR[pl.id], opacity: locked ? 0.4 : 1 } }),
        h('div', { style: { flex: 1 } }, h('b', {}, name), h('div', { class: 'muted' }, tn(pl.mechanic)), !booted && h('div', { class: 'muted' }, t('map.bootNeeded')), booted && locked && h('div', { class: 'muted' }, t('map.locked'))),
        h('button', { class: 'primary', 'data-go': name, disabled: !booted || locked || s.area !== 'ship', onclick: () => { this.closeModal(); this.actions.travel(pl.id); } }, t('map.go')));
    }), this.closeBtn());
  }
  pausePanel() {
    return h('div', { class: 'panel' }, h('h2', {}, t('pause.title')), h('div', { class: 'row' }, h('button', { class: 'primary', 'data-k': 'resume', onclick: () => this.closeModal() }, t('pause.resume')),
      h('button', { 'data-k': 'settings', onclick: () => { this.modalName = null; this.openModal('settings'); } }, t('pause.settings')), h('button', { 'data-k': 'quit', onclick: () => { this.closeModal(); this.actions.quit(); } }, t('pause.quit'))));
  }
  settingsPanel() { return settingsPanel({ settings: this.settings, keys: this.keys, audio: this.audio, onClose: () => { this.modalName = null; this.closeModal(); this.openModal('pause'); } }); }
  keypadPanel() {
    const code = this.state.codes.get('signal_gate')?.code ?? null;
    return h('div', { class: 'panel' }, h('h2', {}, t('keypad.title')), code && h('div', { class: 'muted', 'data-k': 'scanned' }, `${t('keypad.code')}: ${code.map((i) => SYMBOLS[i]).join(' ')}`),
      h('div', { class: 'disp', 'data-k': 'disp' }, this.entry.map((i) => SYMBOLS[i]).join(' ') || '—'),
      h('div', { class: 'row' }, SYMBOLS.map((sym, i) => h('button', { class: 'sym', 'data-sym': i, onclick: () => { if (this.entry.length < 4) { this.entry.push(i); this.audio?.sfx('click'); this.renderModal(); } } }, sym))),
      h('div', { class: 'row' }, h('button', { 'data-k': 'clear', onclick: () => { this.entry = []; this.renderModal(); } }, t('keypad.clear')),
        h('button', { class: 'primary', 'data-k': 'send', disabled: this.entry.length !== 4, onclick: () => { this.actions.input('signal_gate', this.entry.slice()); this.entry = []; this.renderModal(); } }, t('keypad.send'))), this.closeBtn());
  }
  lockerPanel() {
    const s = this.state;
    return h('div', { class: 'panel' }, h('h2', {}, t('locker.title')), Object.entries(s.stock).map(([id, n]) => h('div', { class: 'planet' }, icon(id, 36), h('div', { style: { flex: 1 } }, `${tn(ITEMS[id].name)} — ${t('locker.left')} ${n}`),
      h('button', { 'data-take': id, disabled: n < 1 || s.count(id) > 0, onclick: () => this.actions.take(id) }, t('locker.take')))), this.closeBtn());
  }
  resultsPanel() {
    const r = this.state.result ?? { ok: false, players: [] }, ms = r.durationMs ?? 0, mins = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
    return h('div', { class: 'panel' }, h('h1', {}, r.ok ? t('res.victory') : t('res.over')), r.reason && h('p', { class: 'muted' }, t(`res.reason.${r.reason}`)),
      h('p', {}, `${t('res.time')}: ${mins} · ${t('res.deaths')}: ${r.deaths ?? 0}${r.mode === 'endless' ? ` · ${t('res.sectors')}: ${r.sectors ?? 0}` : ''}`),
      h('table', { class: 'res' }, r.players.map((p) => h('tr', {}, h('td', {}, p.username), h('td', {}, CHARACTERS[p.character]?.name), h('td', {}, `${t('res.exp')} +${p.exp}`), h('td', {}, `Lv ${p.level}`)))),
      h('button', { class: 'primary', 'data-k': 'back', onclick: () => { this.actions.backToLobby(); } }, t('res.back')), h('div', { class: 'muted', 'data-k': 'wait' }));
  }
}
