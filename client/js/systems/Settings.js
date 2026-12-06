import { setLang } from './i18n.js';
const KEY = 'sc_settings';
const DEFAULTS = { master: 0.8, music: 0.5, sfx: 0.8, lang: 'vi' };
const clamp01 = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);

export class Settings {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage; this.v = { ...DEFAULTS }; this.listeners = new Set();
    try {
      const s = JSON.parse(storage?.getItem(KEY) ?? '{}');
      for (const k of ['master', 'music', 'sfx']) this.v[k] = clamp01(s[k], DEFAULTS[k]);
      if (s.lang === 'vi' || s.lang === 'en') this.v.lang = s.lang;
    } catch { /* keep defaults */ }
    setLang(this.v.lang);
  }
  get(k) { return this.v[k]; }
  set(k, val) {
    if (!(k in DEFAULTS)) return;
    this.v[k] = k === 'lang' ? (val === 'en' ? 'en' : 'vi') : clamp01(val, DEFAULTS[k]);
    if (k === 'lang') setLang(this.v.lang);
    try { this.storage?.setItem(KEY, JSON.stringify(this.v)); } catch { /* ignore */ }
    this.listeners.forEach((f) => f(k, this.v[k]));
  }
  onChange(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  toggleFullscreen() {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {});
  }
}
