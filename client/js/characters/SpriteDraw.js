// Procedural cartoon sprites (self-made, no external assets). Drawn facing right; flip in the engine for left.
import { CHARACTERS } from '../../../shared/characters.js';
import { OUTFITS } from '../../../shared/achievements.js';

export const FRAME = 64;
export const ANIMS = {
  idle: { n: 4, rate: 4, loop: true }, walk: { n: 6, rate: 9, loop: true }, run: { n: 6, rate: 13, loop: true }, jump: { n: 2, rate: 6, loop: false },
  fall: { n: 2, rate: 6, loop: true }, interact: { n: 4, rate: 8, loop: false }, 'use-tool': { n: 4, rate: 8, loop: false }, celebrate: { n: 6, rate: 8, loop: true },
};
export const ANIM_ORDER = Object.keys(ANIMS);

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
export function palette(color, outfit = 'default') {
  const p = { suit: color, dark: shade(color, -0.22), trim: '#f4f7ff', visor: '#1b2a55', skin: '#f2c9a0' };
  if (outfit === 'stellar') { p.trim = '#7df3ff'; p.dark = shade(color, -0.3); }
  if (outfit === 'crimson') { p.suit = shade(color, -0.12); p.trim = '#ff5b6b'; p.dark = shade(color, -0.34); }
  if (outfit === 'gold') { p.trim = '#ffd75e'; p.visor = '#3a2a08'; }
  if (outfit === 'camo') { p.suit = '#6b7a4a'; p.dark = '#4a5a32'; p.trim = color; }
  if (outfit === 'cosmic') { p.suit = '#2a1a5a'; p.dark = '#1a1040'; p.trim = color; p.visor = '#0a0830'; }
  return p;
}
const rr = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const ell = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

function pose(anim, i) {
  const a = ANIMS[anim], ph = (i / a.n) * Math.PI * 2, s = Math.sin(ph), k = Math.cos(ph);
  const P = { bob: 0, legA: 0, legB: 0, armA: 0, armB: 0, lean: 0, tool: false };
  if (anim === 'idle') { P.bob = s * 1; P.armA = s * 0.15; P.armB = -s * 0.15; }
  if (anim === 'walk') { P.bob = Math.abs(s) * -1.5; P.legA = s * 0.7; P.legB = -s * 0.7; P.armA = -s * 0.6; P.armB = s * 0.6; }
  if (anim === 'run') { P.bob = Math.abs(s) * -3; P.legA = s * 1.1; P.legB = -s * 1.1; P.armA = -s * 1; P.armB = s * 1; P.lean = 3; }
  if (anim === 'jump') { P.bob = -4 - k * 1.5; P.legA = 0.6 + k * 0.25; P.legB = -0.3 - k * 0.25; P.armA = -2.4 + k * 0.3; P.armB = -2.0 - k * 0.3; }
  if (anim === 'fall') { P.bob = 1; P.legA = -0.3 + s * 0.15; P.legB = 0.3 - s * 0.15; P.armA = -2.6 + k * 0.2; P.armB = -2.4 - k * 0.2; }
  if (anim === 'interact') { P.armA = -1.2 - Math.abs(s) * 0.5; P.lean = 2; }
  if (anim === 'use-tool') { P.armA = -1.0 + s * 0.9; P.lean = 3; P.tool = true; }
  if (anim === 'celebrate') { P.bob = -Math.abs(s) * 4; P.armA = -2.7 + s * 0.3; P.armB = -2.7 - s * 0.3; P.legA = s * 0.3; P.legB = -s * 0.3; }
  return P;
}

// Suit decoration, clipped to the torso. Each outfit has its own pattern so they differ by more than colour.
function bodyPattern(c, outfit, pal) {
  const kind = OUTFITS[outfit]?.pattern ?? 'none'; if (kind === 'none') return;
  c.save(); c.beginPath(); c.roundRect(-11, -42, 22, 26, 8); c.clip();
  if (kind === 'stars') { c.fillStyle = '#ffffff'; for (const [x, y] of [[-6, -38], [4, -34], [-3, -26], [7, -22], [-8, -20]]) { c.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 1.2566; c.lineTo(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6); c.lineTo(x + Math.cos(a + 0.628) * 1.1, y + Math.sin(a + 0.628) * 1.1); } c.fill(); } }
  if (kind === 'stripes') { c.strokeStyle = pal.dark; c.lineWidth = 3; for (let x = -26; x < 26; x += 7) { c.beginPath(); c.moveTo(x, -44); c.lineTo(x + 22, -14); c.stroke(); } }
  if (kind === 'chevron') { c.strokeStyle = pal.trim; c.lineWidth = 2; for (let y = -40; y < -14; y += 7) { c.beginPath(); c.moveTo(-10, y); c.lineTo(0, y + 5); c.lineTo(10, y); c.stroke(); } }
  if (kind === 'camo') { for (const [x, y, r, col] of [[-6, -36, 6, '#4a5a32'], [6, -30, 5, '#3a4426'], [-4, -22, 6, '#8a9a5a'], [8, -38, 4, '#8a9a5a'], [-9, -28, 4, '#3a4426']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0.5, 0, 7); c.fill(); } }
  if (kind === 'galaxy') { const g = c.createLinearGradient(-11, -42, 11, -16); g.addColorStop(0, '#5a2fa0'); g.addColorStop(1, '#1a1040'); c.fillStyle = g; c.fillRect(-11, -42, 22, 26); c.fillStyle = '#ffffff'; for (const [x, y] of [[-7, -38], [5, -36], [-2, -30], [8, -26], [-8, -22], [2, -20]]) c.fillRect(x, y, 1.6, 1.6); c.fillStyle = '#ff9ad5'; c.beginPath(); c.arc(4, -28, 3, 0, 7); c.fill(); }
  c.restore();
}

// Draws one frame inside the FRAME x FRAME cell whose top-left is (ox, oy).
export function drawCharacter(c, charId, outfit, anim, i, ox = 0, oy = 0) {
  const ch = CHARACTERS[charId], pal = palette(ch.color, outfit), P = pose(anim, i);
  c.save(); c.translate(ox + 32 + P.lean * 0.3, oy + 62 + P.bob); c.scale(0.86, 0.86); // keep head + hat inside the 64px cell
  c.lineCap = 'round';
  // back items (silhouette differs per character)
  if (charId === 'luna') { rr(c, -19, -37, 10, 20, 4, '#8a5a2b'); rr(c, -19, -37, 10, 5, 3, '#b07a3f'); ell(c, -10, -52, 6, 3, '#4a2e17'); }
  if (charId === 'atlas') { c.strokeStyle = pal.trim; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -50); c.lineTo(-14, -64); c.stroke(); ell(c, -14, -65, 3, 3, '#ff6b6b'); }
  if (charId === 'zen') { rr(c, -18, -38, 8, 18, 3, pal.dark); }
  if (charId === 'nova') { rr(c, -18, -38, 10, 16, 3, '#6b4a2a'); }
  // legs (rear first)
  const leg = (ang, col) => { c.save(); c.translate(0, -18); c.rotate(ang); rr(c, -4, 0, 8, 17, 4, col); rr(c, -4, 13, 11, 5, 2.5, '#2a2f55'); c.restore(); };
  leg(P.legB, pal.dark); leg(P.legA, pal.suit);
  // body
  rr(c, -11, -42, 22, 26, 8, pal.suit); bodyPattern(c, outfit, pal); rr(c, -11, -28, 22, 4, 0, pal.trim);
  if (charId === 'nova') { rr(c, -11, -25, 22, 5, 1, '#6b4a2a'); rr(c, 3, -25, 6, 8, 2, '#8a8f9c'); }
  if (charId === 'atlas') { rr(c, -9, -42, 18, 5, 2, '#ffffff'); ell(c, 0, -22, 3, 3, '#7df3ff'); }
  if (charId === 'zen') { rr(c, -2, -42, 4, 26, 0, pal.trim); }
  if (charId === 'luna') { c.fillStyle = pal.trim; c.beginPath(); c.moveTo(-11, -42); c.lineTo(11, -26); c.lineTo(11, -22); c.lineTo(-11, -38); c.fill(); }
  // front arm
  const arm = (ang, col) => { c.save(); c.translate(0, -38); c.rotate(ang); rr(c, -3.5, 0, 7, 15, 3.5, col); ell(c, 0, 16, 4, 4, '#ffffff'); if (P.tool && col === pal.suit) { rr(c, -2, 16, 4, 12, 1, '#c9ced9'); ell(c, 0, 29, 4, 3, '#ffcc4d'); } c.restore(); };
  arm(P.armB, pal.dark); arm(P.armA, pal.suit);
  // head + helmet
  ell(c, 0, -52, 14, 14, pal.trim); ell(c, 2, -52, 11, 10, pal.visor);
  ell(c, 5, -54, 3, 2.2, 'rgba(255,255,255,.85)');
  if (charId === 'atlas') { c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.arc(5, -52, 4, 0, 7); c.stroke(); }
  if (charId === 'zen') { rr(c, -12, -60, 24, 4, 2, pal.suit); rr(c, 6, -58, 8, 3, 1, pal.trim); }
  if (charId === 'nova') { rr(c, -12, -64, 24, 5, 3, '#ffcc4d'); }
  if (charId === 'luna') { ell(c, -13, -50, 4, 6, '#4a2e17'); }
  if (outfit === 'stellar') { c.fillStyle = '#7df3ff'; c.beginPath(); c.arc(6, -33, 2.5, 0, 7); c.fill(); }
  if (outfit === 'gold') { rr(c, -11, -42, 22, 3, 1, '#ffd75e'); }
  c.restore();
}

// Returns {canvas, frames, anims} ready for Phaser (textures.addCanvas + frame table).
export function buildSpriteSheet(charId, outfit = 'default', doc = document) {
  const cols = 8, rows = ANIM_ORDER.length, canvas = doc.createElement('canvas');
  canvas.width = FRAME * cols; canvas.height = FRAME * rows;
  const c = canvas.getContext('2d'), frames = [], anims = {};
  ANIM_ORDER.forEach((anim, row) => {
    const names = [];
    for (let i = 0; i < ANIMS[anim].n; i++) {
      drawCharacter(c, charId, outfit, anim, i, i * FRAME, row * FRAME);
      const name = `${anim}_${i}`; frames.push({ name, x: i * FRAME, y: row * FRAME, w: FRAME, h: FRAME }); names.push(name);
    }
    anims[anim] = { frames: names, frameRate: ANIMS[anim].rate, repeat: ANIMS[anim].loop ? -1 : 0 };
  });
  return { canvas, frames, anims };
}
