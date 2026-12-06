// All audio is synthesised with the Web Audio API: no audio files, no licensing issues.
const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);
const SFX = {
  click:    [{ f: 660, d: 0.06, type: 'square', v: 0.12 }],
  pickup:   [{ f: 660, d: 0.08, v: 0.25 }, { f: 880, d: 0.12, v: 0.25, at: 0.07 }],
  interact: [{ f: 330, d: 0.07, type: 'triangle', v: 0.3 }, { f: 440, d: 0.09, type: 'triangle', v: 0.3, at: 0.06 }],
  jump:     [{ f: 300, d: 0.14, type: 'square', v: 0.1, slide: 300 }],
  error:    [{ f: 180, d: 0.18, type: 'sawtooth', v: 0.16, slide: -60 }],
  warning:  [{ f: 880, d: 0.12, type: 'square', v: 0.16 }, { f: 880, d: 0.12, type: 'square', v: 0.16, at: 0.2 }, { f: 880, d: 0.12, type: 'square', v: 0.16, at: 0.4 }],
  puzzle:   [{ f: 523, d: 0.12, v: 0.25 }, { f: 659, d: 0.12, v: 0.25, at: 0.1 }, { f: 784, d: 0.2, v: 0.25, at: 0.2 }],
  quest:    [{ f: 392, d: 0.15, v: 0.28 }, { f: 523, d: 0.15, v: 0.28, at: 0.14 }, { f: 659, d: 0.15, v: 0.28, at: 0.28 }, { f: 784, d: 0.35, v: 0.28, at: 0.42 }],
  craft:    [{ f: 220, d: 0.08, type: 'sawtooth', v: 0.12 }, { f: 330, d: 0.1, type: 'triangle', v: 0.25, at: 0.08 }],
  scan:     [{ f: 500, d: 0.4, type: 'sine', v: 0.2, slide: 700 }],
  hurt:     [{ f: 140, d: 0.2, type: 'sawtooth', v: 0.2, slide: -80 }],
  levelup:  [{ f: 523, d: 0.1, v: 0.25 }, { f: 659, d: 0.1, v: 0.25, at: 0.1 }, { f: 784, d: 0.1, v: 0.25, at: 0.2 }, { f: 1047, d: 0.4, v: 0.25, at: 0.3 }],
};
// Music: [midi note | null] per step, plus tempo and waveform.
const TRACKS = {
  menu:   { bpm: 84, type: 'triangle', notes: [60, null, 64, null, 67, null, 64, null, 62, null, 65, null, 69, null, 65, null], pad: [48, 55] },
  ship:   { bpm: 70, type: 'sine', notes: [57, null, null, 60, null, null, 64, null, null, 60, null, null], pad: [45, 52], hum: 55 },
  dustra: { bpm: 72, type: 'triangle', notes: [57, null, 60, 62, null, 60, null, 57, 55, null, 57, null, 52, null, null, null], pad: [45, 52], wind: true },
  frost:   { bpm: 60, type: 'sine', notes: [72, null, 76, null, 79, null, 76, null, 74, null, 71, null, null, null, null, null], pad: [48, 55], wind: true },
  crystal: { bpm: 90, type: 'triangle', notes: [64, 68, 71, 76, 71, 68, 64, null, 66, 69, 73, 78, 73, 69, 66, null], pad: [52, 56], hum: 110 },
  aquaria: { bpm: 66, type: 'sine', notes: [60, null, 64, null, 67, null, 71, null, 67, null, 64, null], pad: [48, 55] },
  ignis:   { bpm: 84, type: 'sawtooth', notes: [45, null, 45, 48, null, 45, null, 50, 48, null, 45, null], pad: [33, 40], hum: 41 },
  nexus:   { bpm: 100, type: 'square', notes: [57, null, 60, null, 64, 60, null, 57, 55, null, 59, null, 62, 59, null, null], pad: [45, 52] },
  omega:   { bpm: 78, type: 'triangle', notes: [58, null, 61, null, 64, null, 63, null, 60, null, 57, null], pad: [46, 53, 59], hum: 58, wind: true },
  verdant:{ bpm: 96, type: 'triangle', notes: [64, 67, null, 71, 69, null, 67, 64, null, 62, 64, null, 59, null, 62, null], pad: [52, 59], wind: true },
};

export class AudioManager {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.track = null; this.timer = null; this.loops = [];
    settings?.onChange?.(() => this.applyVolumes());
  }
  // Browsers only allow audio after a user gesture, so call this from a click/keydown handler.
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.musicBus = this.ctx.createGain(); this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.master); this.sfxBus.connect(this.master); this.master.connect(this.ctx.destination);
      this.applyVolumes();
    }
    this.ctx.resume?.();
    return true;
  }
  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.get('master'), t, 0.02);
    this.musicBus.gain.setTargetAtTime(s.get('music') * 0.6, t, 0.02);
    this.sfxBus.gain.setTargetAtTime(s.get('sfx'), t, 0.02);
  }
  tone({ f, d = 0.1, type = 'sine', v = 0.2, at = 0, slide = 0 }, bus = this.sfxBus, when = this.ctx.currentTime) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t0 = when + at;
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + d + 0.05);
  }
  sfx(name) {
    if (!this.ctx || !SFX[name]) return false;
    SFX[name].forEach((n) => this.tone(n)); return true;
  }
  stopMusic() {
    clearInterval(this.timer); this.timer = null; this.track = null;
    for (const n of this.loops) { try { n.stop(); } catch { /* already stopped */ } }
    this.loops = [];
  }
  playMusic(name) {
    if (!this.ctx || !TRACKS[name] || this.track === name) return false;
    this.stopMusic(); this.track = name;
    const tr = TRACKS[name], step = 60 / tr.bpm / 2;
    let i = 0;
    const tick = () => {
      const n = tr.notes[i++ % tr.notes.length];
      if (n != null) this.tone({ f: NOTE(n), d: step * 1.8, type: tr.type, v: 0.18 }, this.musicBus);
      if (i % tr.notes.length === 1) tr.pad.forEach((p) => this.tone({ f: NOTE(p), d: step * tr.notes.length * 0.9, type: 'sine', v: 0.1 }, this.musicBus));
    };
    tick(); this.timer = setInterval(tick, step * 1000);
    // ambient layers
    if (tr.hum) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = tr.hum; g.gain.value = 0.08; o.connect(g); g.connect(this.musicBus); o.start(); this.loops.push(o); }
    if (tr.wind) {
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      src.buffer = buf; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 400; g.gain.value = 0.06;
      src.connect(lp); lp.connect(g); g.connect(this.musicBus); src.start(); this.loops.push(src);
    }
    return true;
  }
}
export const SFX_NAMES = Object.keys(SFX), TRACK_NAMES = Object.keys(TRACKS);
