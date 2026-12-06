export const DEFAULT_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', jump: 'Space', interact: 'KeyE', skill: 'KeyF', tool: 'KeyQ',
  inventory: 'Tab', map: 'KeyM', quests: 'KeyJ', chat: 'Enter', pause: 'Escape', slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4',
};
export const ACTIONS = Object.keys(DEFAULT_KEYS);
const KEY = 'sc_keys';

export class Keybinds {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage; this.map = { ...DEFAULT_KEYS };
    try {
      const saved = JSON.parse(storage?.getItem(KEY) ?? '{}');
      for (const a of ACTIONS) if (typeof saved[a] === 'string' && /^[A-Za-z0-9]{1,20}$/.test(saved[a])) this.map[a] = saved[a];
      this.dedupe();
    } catch { /* corrupt storage: keep defaults */ }
  }
  // Two actions can never share a key: later duplicates fall back to their default or are dropped to ''.
  dedupe() {
    const seen = new Set();
    for (const a of ACTIONS) { if (seen.has(this.map[a])) this.map[a] = DEFAULT_KEYS[a] && !seen.has(DEFAULT_KEYS[a]) ? DEFAULT_KEYS[a] : ''; seen.add(this.map[a]); }
  }
  get(action) { return this.map[action]; }
  matches(action, code) { return !!code && this.map[action] === code; }
  actionFor(code) { return ACTIONS.find((a) => this.map[a] === code) ?? null; }
  // Rebinding onto a key used by another action swaps the two bindings.
  rebind(action, code) {
    if (!ACTIONS.includes(action) || typeof code !== 'string' || !code) return false;
    const other = this.actionFor(code);
    if (other && other !== action) this.map[other] = this.map[action];
    this.map[action] = code; this.save(); return true;
  }
  reset() { this.map = { ...DEFAULT_KEYS }; this.save(); }
  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.map)); } catch { /* storage full or blocked */ } }
  label(action) { return Keybinds.pretty(this.map[action]); }
  static pretty(code) { return (code ?? '').replace(/^Key/, '').replace(/^Digit/, '').replace('Escape', 'Esc').replace('Space', 'Space') || '—'; }
}
