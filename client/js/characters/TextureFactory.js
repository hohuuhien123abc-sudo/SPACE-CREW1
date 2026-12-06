// Procedural textures for items, machines, terrain and backgrounds. Every function returns a canvas.
import { ITEMS } from '../../../shared/items.js';

const mk = (w, h, doc = document) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; return c; };
const rr = (c, x, y, w, h, r, fill, stroke) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };

const ITEM_STYLE = { ice_core: '#9fe0ff', prism: '#ff9ad5', pearl: '#f4efe6', magma_stone: '#ff6a2f', circuit: '#58e0a8', omega_core: '#b57bff', relic: '#e0b45a', metal: '#aab4c8', crystal: '#b57bff', energy_cell: '#ffd84d', bio_sample: '#58e08a', data_chip: '#5cc8ff', fuel: '#ff8a4d',
  scanner: '#5cc8ff', repair_tool: '#ff8a3d', flashlight: '#fff2a8', beacon: '#ff5b8a', battery: '#ffd84d', oxygen_tank: '#7df3ff' };

export function itemIcon(id, size = 40, doc = document) {
  const cv = mk(size, size, doc), c = cv.getContext('2d'), col = ITEM_STYLE[id] ?? '#fff', s = size / 40;
  c.scale(s, s); c.lineWidth = 2; c.strokeStyle = '#10163a';
  switch (id) {
    case 'metal': rr(c, 6, 14, 28, 14, 3, col, '#10163a'); rr(c, 10, 8, 20, 8, 2, '#d5dbe8', '#10163a'); break;
    case 'crystal': c.fillStyle = col; c.beginPath(); c.moveTo(20, 4); c.lineTo(31, 16); c.lineTo(24, 36); c.lineTo(14, 36); c.lineTo(9, 16); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(20, 4); c.lineTo(14, 17); c.lineTo(20, 34); c.closePath(); c.fill(); break;
    case 'energy_cell': rr(c, 11, 8, 18, 28, 4, col, '#10163a'); rr(c, 16, 4, 8, 5, 1, '#c9ced9', '#10163a'); c.fillStyle = '#10163a'; c.beginPath(); c.moveTo(22, 14); c.lineTo(16, 24); c.lineTo(21, 24); c.lineTo(18, 32); c.lineTo(25, 21); c.lineTo(20, 21); c.closePath(); c.fill(); break;
    case 'bio_sample': rr(c, 14, 4, 12, 30, 6, 'rgba(255,255,255,.5)', '#10163a'); rr(c, 15, 18, 10, 15, 5, col); break;
    case 'data_chip': rr(c, 7, 9, 26, 22, 3, col, '#10163a'); c.fillStyle = '#10163a'; for (let i = 0; i < 4; i++) c.fillRect(11 + i * 6, 5, 3, 5); rr(c, 13, 16, 14, 8, 1, '#10163a'); break;
    case 'fuel': rr(c, 9, 10, 22, 26, 4, col, '#10163a'); rr(c, 15, 4, 10, 7, 2, '#c9ced9', '#10163a'); c.fillStyle = '#10163a'; c.beginPath(); c.arc(20, 24, 5, 0, 7); c.fill(); break;
    case 'relic': c.fillStyle = col; c.beginPath(); c.moveTo(20, 4); c.lineTo(34, 18); c.lineTo(28, 36); c.lineTo(12, 36); c.lineTo(6, 18); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#10163a'; c.beginPath(); c.moveTo(20, 10); c.lineTo(20, 30); c.moveTo(13, 20); c.lineTo(27, 20); c.stroke(); break;
    case 'ice_core': c.fillStyle = col; c.beginPath(); c.moveTo(20, 3); c.lineTo(32, 14); c.lineTo(28, 34); c.lineTo(12, 34); c.lineTo(8, 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(20, 3); c.lineTo(14, 14); c.lineTo(20, 30); c.closePath(); c.fill(); break;
    case 'prism': c.fillStyle = col; c.beginPath(); c.moveTo(20, 5); c.lineTo(35, 33); c.lineTo(5, 33); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 26); c.lineTo(28, 22); c.stroke(); break;
    case 'pearl': c.fillStyle = col; c.beginPath(); c.arc(20, 21, 13, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(15, 16, 4, 0, 7); c.fill(); break;
    case 'magma_stone': c.fillStyle = '#3a1f1a'; c.beginPath(); c.moveTo(8, 28); c.lineTo(12, 10); c.lineTo(26, 7); c.lineTo(34, 24); c.lineTo(26, 34); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 14); c.lineTo(20, 22); c.lineTo(17, 30); c.moveTo(20, 22); c.lineTo(29, 20); c.stroke(); break;
    case 'circuit': rr(c, 6, 8, 28, 24, 3, '#10163a', '#10163a'); c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(10, 14); c.lineTo(20, 14); c.lineTo(20, 24); c.lineTo(30, 24); c.moveTo(10, 26); c.lineTo(15, 26); c.stroke(); c.fillStyle = col; for (const [x, y] of [[10, 14], [30, 24], [15, 26]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } break;
    case 'omega_core': c.fillStyle = col; c.beginPath(); c.arc(20, 20, 14, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#10163a'; c.beginPath(); c.arc(20, 20, 8, 0, 7); c.fill(); c.strokeStyle = '#ffd7ff'; c.lineWidth = 2.5; c.beginPath(); c.arc(20, 21, 5, Math.PI * 0.2, Math.PI * 1.8); c.stroke(); break;
    case 'scanner': rr(c, 9, 6, 22, 30, 5, col, '#10163a'); rr(c, 13, 10, 14, 12, 2, '#10163a'); c.strokeStyle = col; c.beginPath(); c.arc(20, 16, 4, 0, 7); c.stroke(); break;
    case 'repair_tool': c.fillStyle = col; c.save(); c.translate(20, 20); c.rotate(-0.8); rr(c, -3, -16, 6, 32, 2, col, '#10163a'); rr(c, -9, -20, 18, 9, 3, '#c9ced9', '#10163a'); c.restore(); break;
    case 'flashlight': c.save(); c.translate(20, 20); c.rotate(-0.6); rr(c, -5, -12, 10, 26, 3, '#4a5280', '#10163a'); rr(c, -8, -18, 16, 9, 2, col, '#10163a'); c.restore(); break;
    case 'beacon': rr(c, 16, 18, 8, 18, 2, '#4a5280', '#10163a'); c.fillStyle = col; c.beginPath(); c.arc(20, 14, 8, 0, 7); c.fill(); c.stroke(); break;
    case 'battery': rr(c, 6, 12, 26, 18, 3, col, '#10163a'); rr(c, 32, 17, 4, 8, 1, '#c9ced9', '#10163a'); c.fillStyle = '#10163a'; c.fillRect(11, 16, 4, 10); c.fillRect(18, 16, 4, 10); break;
    case 'oxygen_tank': rr(c, 12, 8, 16, 28, 8, col, '#10163a'); rr(c, 16, 3, 8, 6, 2, '#c9ced9', '#10163a'); c.fillStyle = '#10163a'; c.font = 'bold 11px sans-serif'; c.fillText('O₂', 13, 27); break;
    default: rr(c, 8, 8, 24, 24, 4, col, '#10163a');
  }
  return cv;
}
export const ITEM_IDS = Object.keys(ITEMS);

const MACHINE_COL = { console: '#5cc8ff', engine: '#ff8a3d', power: '#ffd84d', lab: '#58e08a', storage: '#aab4c8', heal: '#ff6b8a', comms: '#b57bff', pad: '#7df3ff', scan: '#c9a24a',
  plate: '#ffcc4d', brazier: '#ff8a3d', mirror: '#9fe0ff', switch: '#58e0a8', glyph: '#e0b45a', pillar: '#c9a66a', shelter: '#7a86c8', door: '#8a6a3b', console_a: '#ff8a3d', console_b: '#5cc8ff', crate: '#a8793f', terminal: '#58e08a', keypad: '#5cc8ff', relay: '#ff5b8a', bed: '#7a86c8' };
export const MACHINE_KINDS = Object.keys(MACHINE_COL);
export function machineSprite(kind, w = 64, h = 64, doc = document) {
  const cv = mk(w, h, doc), c = cv.getContext('2d'), col = MACHINE_COL[kind] ?? '#fff';
  c.lineWidth = 3; c.strokeStyle = '#10163a';
  if (kind === 'plate') { rr(c, 4, h - 14, w - 8, 12, 4, col, '#10163a'); rr(c, 12, h - 12, w - 24, 4, 2, '#fff7c9'); return cv; }
  if (kind === 'crate') { rr(c, 4, 4, w - 8, h - 8, 4, col, '#10163a'); c.beginPath(); c.moveTo(6, 6); c.lineTo(w - 6, h - 6); c.moveTo(w - 6, 6); c.lineTo(6, h - 6); c.stroke(); return cv; }
  if (kind === 'pad') { rr(c, 2, h - 12, w - 4, 10, 3, '#3b4575', '#10163a'); rr(c, 10, h - 10, w - 20, 4, 2, col); return cv; }
  if (kind === 'relay') { rr(c, w / 2 - 8, h - 40, 16, 38, 5, '#3b4575', '#10163a'); c.fillStyle = col; c.beginPath(); c.arc(w / 2, h - 44, 10, 0, 7); c.fill(); c.stroke(); return cv; }
  if (kind === 'brazier') { rr(c, w / 2 - 14, h - 26, 28, 22, 6, '#4a3a5a', '#10163a'); c.fillStyle = col; c.beginPath(); c.moveTo(w / 2, 10); c.quadraticCurveTo(w / 2 + 16, 34, w / 2, h - 22); c.quadraticCurveTo(w / 2 - 16, 34, w / 2, 10); c.fill(); c.stroke(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.ellipse(w / 2, 40, 5, 9, 0, 0, 7); c.fill(); return cv; }
  if (kind === 'mirror') { rr(c, w / 2 - 4, h - 22, 8, 20, 2, '#3b4575', '#10163a'); c.save(); c.translate(w / 2, 26); c.rotate(-0.5); rr(c, -17, -22, 34, 44, 6, col, '#10163a'); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-12, -16, 7, 30); c.restore(); return cv; }
  if (kind === 'switch') { rr(c, 8, h - 40, w - 16, 38, 6, '#3b4575', '#10163a'); rr(c, w / 2 - 8, h - 34, 16, 26, 4, col, '#10163a'); c.fillStyle = '#10163a'; c.fillRect(w / 2 - 4, h - 28, 8, 5); return cv; }
  if (kind === 'pillar') { rr(c, w / 2 - 12, 6, 24, h - 8, 5, col, '#10163a'); rr(c, w / 2 - 17, 2, 34, 9, 3, '#e6cf9c', '#10163a'); c.fillStyle = '#10163a'; c.beginPath(); c.arc(w / 2, 30, 6, 0, 7); c.fill(); return cv; }
  if (kind === 'glyph') { rr(c, 4, 4, w - 8, h - 6, 6, col, '#10163a'); c.strokeStyle = '#10163a'; c.lineWidth = 3; for (const [x, y] of [[18, 20], [32, 20], [46, 20], [18, 40], [32, 40], [46, 40]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.moveTo(x - 5, y + 9); c.lineTo(x + 5, y + 9); c.stroke(); } return cv; }
  if (kind === 'shelter') { c.fillStyle = '#5a4a3a'; c.strokeStyle = '#10163a'; c.beginPath(); c.moveTo(4, h - 4); c.lineTo(w / 2, 6); c.lineTo(w - 4, h - 4); c.closePath(); c.fill(); c.stroke(); rr(c, w / 2 - 9, h - 26, 18, 22, 4, '#10163a'); c.fillStyle = col; c.fillRect(w / 2 - 3, 12, 6, 6); return cv; }
  if (kind === 'door') { rr(c, w / 2 - 12, 2, 24, h - 4, 4, col, '#10163a'); rr(c, w / 2 - 6, 10, 12, h - 22, 3, '#5d4526'); return cv; }
  if (kind === 'scan') { rr(c, w / 2 - 10, 6, 20, h - 8, 4, col, '#10163a'); c.fillStyle = '#10163a'; for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 6, 14 + i * 9, 12, 3); return cv; }
  rr(c, 6, 10, w - 12, h - 14, 8, '#3b4575', '#10163a');
  rr(c, 12, 16, w - 24, (h - 14) / 2, 5, col);
  c.fillStyle = '#10163a'; c.fillRect(14, h - 22, w - 28, 4);
  if (kind === 'engine') { c.fillStyle = '#10163a'; c.beginPath(); c.arc(w / 2, 30, 10, 0, 7); c.fill(); c.fillStyle = '#ffcc4d'; c.beginPath(); c.arc(w / 2, 30, 5, 0, 7); c.fill(); }
  if (kind === 'power') { c.fillStyle = '#10163a'; c.beginPath(); c.moveTo(w / 2 + 2, 20); c.lineTo(w / 2 - 8, 34); c.lineTo(w / 2, 34); c.lineTo(w / 2 - 3, 46); c.lineTo(w / 2 + 9, 30); c.lineTo(w / 2 + 1, 30); c.fill(); }
  if (kind === 'lab') { c.strokeStyle = '#10163a'; c.beginPath(); c.arc(w / 2, 32, 9, 0, 7); c.stroke(); }
  if (kind === 'heal') { c.fillStyle = '#fff'; c.fillRect(w / 2 - 3, 20, 6, 22); c.fillRect(w / 2 - 11, 28, 22, 6); }
  if (kind === 'comms') { c.strokeStyle = '#10163a'; for (let r = 5; r <= 14; r += 4.5) { c.beginPath(); c.arc(w / 2, 36, r, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } }
  return cv;
}

export function groundTile(doc = document) {
  const cv = mk(64, 64, doc), c = cv.getContext('2d');
  c.fillStyle = '#4a3a2e'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#35db8c'; c.fillRect(0, 0, 64, 12); c.fillStyle = '#1fa86a'; c.fillRect(0, 10, 64, 4);
  c.fillStyle = '#5d4a3a'; for (const [x, y] of [[8, 28], [34, 22], [50, 44], [18, 50]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
  c.fillStyle = '#7dffb8'; for (const x of [6, 22, 40, 56]) c.fillRect(x, -2 + 0, 2, 5);
  return cv;
}
export function platformTile(doc = document) {
  const cv = mk(64, 20, doc), c = cv.getContext('2d');
  rr(c, 0, 0, 64, 20, 6, '#5d4a3a'); rr(c, 0, 0, 64, 9, 5, '#35db8c'); return cv;
}
export function shipFloor(doc = document) {
  const cv = mk(64, 64, doc), c = cv.getContext('2d');
  c.fillStyle = '#26305e'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#323e75'; c.lineWidth = 2; c.strokeRect(1, 1, 62, 62);
  c.fillStyle = '#2e3a6e'; c.fillRect(30, 30, 4, 4); return cv;
}
export function glow(size = 64, color = '255,255,255', doc = document) {
  const cv = mk(size, size, doc), c = cv.getContext('2d'), g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${color},0.9)`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(0, 0, size, size); return cv;
}
export function flashlightCone(doc = document) {
  const cv = mk(256, 128, doc), c = cv.getContext('2d'), g = c.createLinearGradient(0, 64, 256, 64);
  g.addColorStop(0, 'rgba(255,244,170,.55)'); g.addColorStop(1, 'rgba(255,244,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 56); c.lineTo(256, 0); c.lineTo(256, 128); c.lineTo(0, 72); c.closePath(); c.fill(); return cv;
}
// Parallax layers for VERDANT: sky gradient, far hills, glowing alien forest.
export function skyLayer(doc = document) {
  const cv = mk(16, 1200, doc), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 1200);
  g.addColorStop(0, '#0a1a3a'); g.addColorStop(0.5, '#1c4a6a'); g.addColorStop(1, '#2f7f6a'); c.fillStyle = g; c.fillRect(0, 0, 16, 1200); return cv;
}
export function hillsLayer(doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d');
  c.fillStyle = '#17375a'; c.beginPath(); c.moveTo(0, 600); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, 330 + Math.sin(x / 90) * 60 + Math.sin(x / 37) * 18); c.lineTo(1024, 600); c.fill();
  c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + Math.random() * 0.5; c.fillRect(Math.random() * 1024, Math.random() * 260, 2, 2); } return cv;
}
export function treesLayer(doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d');
  for (let i = 0; i < 12; i++) {
    const x = 40 + i * 85 + (i % 3) * 12, h = 200 + ((i * 53) % 140);
    c.fillStyle = '#1b5a4a'; c.fillRect(x, 600 - h, 12, h);
    c.fillStyle = i % 2 ? '#2ee6a6' : '#7a6bff'; c.beginPath(); c.ellipse(x + 6, 600 - h, 46, 30, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - 8, 600 - h - 6, 12, 7, 0, 0, 7); c.fill();
  }
  return cv;
}
export function lakeGlow(doc = document) {
  const cv = mk(256, 40, doc), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 40);
  g.addColorStop(0, 'rgba(90,255,230,.85)'); g.addColorStop(1, 'rgba(40,120,200,.2)'); c.fillStyle = g; rr(c, 0, 0, 256, 40, 18, g); return cv;
}

// ---- DUSTRA (desert) ----
export function skyDustra(doc = document) {
  const cv = mk(16, 1200, doc), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 1200);
  g.addColorStop(0, '#3a2a5e'); g.addColorStop(0.45, '#d9784a'); g.addColorStop(1, '#f0b86a'); c.fillStyle = g; c.fillRect(0, 0, 16, 1200); return cv;
}
export function dunesLayer(doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d');
  c.fillStyle = '#fff2c9'; c.globalAlpha = 0.9; c.beginPath(); c.arc(780, 150, 46, 0, 7); c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#b8643f'; c.beginPath(); c.moveTo(0, 600); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 380 + Math.sin(x / 130) * 60 + Math.sin(x / 47) * 12); c.lineTo(1024, 600); c.fill(); return cv;
}
export function ruinsLayer(doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 150, h = 120 + ((i * 71) % 150);
    c.fillStyle = '#8a4e34'; c.fillRect(x, 600 - h, 34, h); c.fillRect(x - 10, 600 - h, 54, 14);
    if (i % 2) { c.fillStyle = '#9c5c3e'; c.fillRect(x + 60, 600 - h * 0.6, 28, h * 0.6); }
  }
  return cv;
}
export function sandTile(doc = document) {
  const cv = mk(64, 64, doc), c = cv.getContext('2d');
  c.fillStyle = '#8a6a3b'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#e8c27a'; c.fillRect(0, 0, 64, 12); c.fillStyle = '#d0a85c'; c.fillRect(0, 10, 64, 4);
  c.fillStyle = '#a58249'; for (const [x, y] of [[10, 30], [38, 24], [52, 46], [20, 52]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } return cv;
}
export function platformSand(doc = document) {
  const cv = mk(64, 20, doc), c = cv.getContext('2d'); rr(c, 0, 0, 64, 20, 6, '#8a5a3b'); rr(c, 0, 0, 64, 9, 5, '#e8c27a'); return cv;
}

// ---- generic planet themes (FROST, CRYSTAL, AQUARIA, IGNIS, NEXUS, OMEGA) ----
export const THEME_ART = {
  frost:   { sky: ['#0f2a4a', '#6fa8d8', '#dff2ff'], hills: ['peaks', '#8fb4d6'], decor: ['icicles', '#cfe8ff'], ground: ['#eaf6ff', '#bcd8f0', '#6b86a8'], plat: ['#eaf6ff', '#8fb4d6'] },
  crystal: { sky: ['#1a0f3a', '#5b2d8a', '#c07bff'], hills: ['crystals', '#7a4fc0'], decor: ['crystals', '#e0c8ff'], ground: ['#b57bff', '#6a4aa0', '#3a2a5e'], plat: ['#d6b0ff', '#6a4aa0'] },
  aquaria: { sky: ['#04264a', '#0b5f9a', '#5cc8e8'], hills: ['waves', '#1479a8'], decor: ['kelp', '#2fd6a2'], ground: ['#e6d6a0', '#b8a878', '#1f5f8a'], plat: ['#e6d6a0', '#2f8aa8'] },
  ignis:   { sky: ['#2a0a0a', '#a8321a', '#ff8a3d'], hills: ['volcano', '#4a1f1a'], decor: ['spires', '#6b2a1f'], ground: ['#ff7a2f', '#6b2a1f', '#3a1f1a'], plat: ['#ff9a4f', '#6b2a1f'] },
  nexus:   { sky: ['#0b1030', '#2a3a7a', '#7a86c8'], hills: ['skyline', '#1f2a5a'], decor: ['towers', '#3a4a8a'], ground: ['#8a93c0', '#4a5280', '#2a2f45'], plat: ['#aab4e8', '#4a5280'] },
  omega:   { sky: ['#06020f', '#2a1050', '#7a2fc0'], hills: ['rings', '#3a1f6a'], decor: ['monoliths', '#5a2fa0'], ground: ['#c08aff', '#4a2a7a', '#1a1030'], plat: ['#d6b0ff', '#4a2a7a'] },
};
function gradient(c, h, stops) { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); return g; }
export function themeSky(name, doc = document) { const cv = mk(16, 1200, doc), c = cv.getContext('2d'); c.fillStyle = gradient(c, 1200, THEME_ART[name].sky); c.fillRect(0, 0, 16, 1200); return cv; }
export function themeHills(name, doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d'), [style, col] = THEME_ART[name].hills; c.fillStyle = col; c.beginPath(); c.moveTo(0, 600);
  for (let x = 0; x <= 1024; x += 16) {
    const f = Math.sin(x / 90) * 40 + Math.sin(x / 31) * 10;
    let y = 380 + f;
    if (style === 'peaks') y = 330 - Math.abs(Math.sin(x / 120)) * 130;
    if (style === 'crystals') y = 360 - (Math.floor(x / 64) % 2 ? 80 : 20) - Math.abs((x % 64) - 32) * -1.2;
    if (style === 'waves') y = 400 + Math.sin(x / 40) * 18 + Math.sin(x / 13) * 4;
    if (style === 'volcano') y = 400 - Math.max(0, 150 - Math.abs(((x + 200) % 520) - 260) * 1.1);
    if (style === 'skyline') y = 360 - ((Math.floor(x / 48) * 37) % 110);
    if (style === 'rings') y = 380 + f;
    c.lineTo(x, y);
  }
  c.lineTo(1024, 600); c.fill();
  if (style === 'rings') { c.strokeStyle = 'rgba(200,150,255,.5)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(760, 160, 120 + i * 22, 28 + i * 6, -0.25, 0, 7); c.stroke(); } }
  if (style === 'volcano') { c.fillStyle = 'rgba(255,140,60,.55)'; for (const x of [200, 720]) { c.beginPath(); c.moveTo(x - 14, 270); c.lineTo(x + 14, 270); c.lineTo(x + 6, 220); c.lineTo(x - 6, 220); c.fill(); } }
  c.fillStyle = '#fff'; c.globalAlpha = 0.5; for (let i = 0; i < 30; i++) c.fillRect(Math.random() * 1024, Math.random() * 200, 2, 2);
  return cv;
}
export function themeDecor(name, doc = document) {
  const cv = mk(1024, 600, doc), c = cv.getContext('2d'), [style, col] = THEME_ART[name].decor;
  for (let i = 0; i < 12; i++) {
    const x = 30 + i * 85 + (i % 3) * 9, h = 150 + ((i * 53) % 170); c.fillStyle = col; c.strokeStyle = 'rgba(255,255,255,.25)';
    if (style === 'icicles') { c.beginPath(); c.moveTo(x - 16, 600); c.lineTo(x, 600 - h); c.lineTo(x + 16, 600); c.fill(); }
    else if (style === 'crystals') { c.beginPath(); c.moveTo(x, 600 - h); c.lineTo(x + 20, 600 - h * 0.6); c.lineTo(x + 12, 600); c.lineTo(x - 12, 600); c.lineTo(x - 20, 600 - h * 0.6); c.closePath(); c.fill(); c.stroke(); }
    else if (style === 'kelp') { c.lineWidth = 8; c.strokeStyle = col; c.beginPath(); c.moveTo(x, 600); for (let k = 1; k <= 6; k++) c.lineTo(x + Math.sin(k + i) * 16, 600 - (h / 6) * k); c.stroke(); }
    else if (style === 'spires') { c.beginPath(); c.moveTo(x - 14, 600); c.lineTo(x - 4, 600 - h); c.lineTo(x + 6, 600 - h * 0.7); c.lineTo(x + 18, 600); c.fill(); c.fillStyle = 'rgba(255,120,40,.5)'; c.fillRect(x - 2, 600 - h * 0.6, 4, h * 0.6); }
    else if (style === 'towers') { c.fillRect(x - 18, 600 - h, 36, h); c.fillStyle = 'rgba(255,240,160,.8)'; for (let r = 0; r < h / 24; r++) if ((r + i) % 3) c.fillRect(x - 10, 600 - h + 8 + r * 24, 6, 8), c.fillRect(x + 4, 600 - h + 8 + r * 24, 6, 8); }
    else { c.fillRect(x - 10, 600 - h, 20, h); c.fillStyle = 'rgba(210,150,255,.8)'; c.beginPath(); c.arc(x, 600 - h + 14, 5, 0, 7); c.fill(); }
  }
  return cv;
}
export function themeGround(name, doc = document) {
  const cv = mk(64, 64, doc), c = cv.getContext('2d'), [top, mid, base] = THEME_ART[name].ground;
  c.fillStyle = base; c.fillRect(0, 0, 64, 64); c.fillStyle = top; c.fillRect(0, 0, 64, 12); c.fillStyle = mid; c.fillRect(0, 10, 64, 5);
  c.fillStyle = 'rgba(255,255,255,.14)'; for (const [x, y] of [[10, 30], [38, 24], [52, 46], [20, 52]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  if (name === 'ignis') { c.strokeStyle = '#ff9a3f'; c.lineWidth = 2; c.beginPath(); c.moveTo(6, 40); c.lineTo(22, 34); c.lineTo(30, 46); c.moveTo(44, 28); c.lineTo(58, 38); c.stroke(); }
  return cv;
}
export function themePlatform(name, doc = document) { const cv = mk(64, 20, doc), c = cv.getContext('2d'), [top, base] = THEME_ART[name].plat; rr(c, 0, 0, 64, 20, 6, base); rr(c, 0, 0, 64, 9, 5, top); return cv; }

// ---- achievement badges ----
const BADGE = { frost: '#9fe0ff', crystal: '#d6a0ff', aquaria: '#5cc8e8', ignis: '#ff8a3d', nexus: '#8a93c0', omega: '#b57bff', dustra: '#e0b45a', endless: '#ffd84d', level: '#58e08a', default: '#ffcc4d' };
export function achievementIcon(a, size = 48, locked = false, doc = document) {
  const cv = mk(size, size, doc), c = cv.getContext('2d'), s = size / 48; c.scale(s, s);
  const key = a.sectors ? 'endless' : a.level ? 'level' : Object.keys(BADGE).find((k) => a.id.startsWith(k)) ?? 'default', col = locked ? '#4a5280' : BADGE[key];
  c.fillStyle = '#10163a'; c.beginPath(); c.arc(24, 24, 23, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(24, 24, 19, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(24, 17, 12, Math.PI, 0); c.fill();
  c.fillStyle = locked ? '#2a3060' : '#10163a'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(a.sectors ? String(a.sectors) : a.level ? String(a.level) : a.id === 'omega_ending' ? 'Ω' : key === 'default' ? '★' : key[0].toUpperCase(), 24, 26);
  return cv;
}
