import { ITEMS } from '../../shared/items.js';
import { INVENTORY_SLOTS } from '../../shared/constants.js';

export class Inventory {
  constructor(size = INVENTORY_SLOTS) { this.slots = Array.from({ length: size }, () => null); }
  count(id) { return this.slots.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0); }
  has(id) { return this.count(id) > 0; }
  // How many of `id` could still be added.
  space(id) {
    const max = ITEMS[id]?.maxStack ?? 0;
    return this.slots.reduce((n, s) => n + (s === null ? max : s.id === id ? max - s.qty : 0), 0);
  }
  canAdd(id, qty) { return !!ITEMS[id] && this.space(id) >= qty; }
  add(id, qty = 1) {
    if (!this.canAdd(id, qty)) return false;
    const max = ITEMS[id].maxStack;
    let left = qty;
    for (const s of this.slots) if (left && s?.id === id && s.qty < max) { const n = Math.min(left, max - s.qty); s.qty += n; left -= n; }
    for (let i = 0; left && i < this.slots.length; i++) if (!this.slots[i]) { const n = Math.min(left, max); this.slots[i] = { id, qty: n }; left -= n; }
    return true;
  }
  remove(id, qty = 1) {
    if (this.count(id) < qty) return false;
    let left = qty;
    for (let i = this.slots.length - 1; left && i >= 0; i--) {
      const s = this.slots[i];
      if (s?.id !== id) continue;
      const n = Math.min(left, s.qty); s.qty -= n; left -= n;
      if (s.qty === 0) this.slots[i] = null;
    }
    return true;
  }
  clone() { const c = new Inventory(this.slots.length); c.slots = this.slots.map((s) => (s ? { ...s } : null)); return c; }
  toJSON() { return this.slots.map((s) => (s ? { ...s } : null)); }
}
