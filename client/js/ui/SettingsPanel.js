import { h, fill } from './dom.js';
import { t, getLang } from '../systems/i18n.js';
import { ACTIONS, Keybinds } from '../systems/Keybinds.js';

const ACTION_LABEL = { vi: { left: 'Sang trái', right: 'Sang phải', up: 'Lên', down: 'Xuống', jump: 'Nhảy', interact: 'Tương tác', skill: 'Kỹ năng', tool: 'Dùng công cụ', inventory: 'Kho đồ', map: 'Bản đồ', quests: 'Nhiệm vụ', chat: 'Chat', pause: 'Tạm dừng', slot1: 'Ô 1', slot2: 'Ô 2', slot3: 'Ô 3', slot4: 'Ô 4' },
  en: { left: 'Move left', right: 'Move right', up: 'Up', down: 'Down', jump: 'Jump', interact: 'Interact', skill: 'Skill', tool: 'Use tool', inventory: 'Inventory', map: 'Map', quests: 'Quests', chat: 'Chat', pause: 'Pause', slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3', slot4: 'Slot 4' } };

// Reusable settings form: volume sliders, language, fullscreen and key rebinding. Used in the menu and in the pause screen.
export function settingsPanel({ settings, keys, audio, onClose }) {
  const root = h('div', { class: 'panel' });
  let listening = null;
  const onKey = (e) => {
    if (!listening) return;
    e.preventDefault(); e.stopPropagation();
    if (e.code !== 'Escape') keys.rebind(listening, e.code);
    listening = null; render();
  };
  window.addEventListener('keydown', onKey, true);
  const slider = (key, label) => h('label', {}, label, h('input', { type: 'range', min: 0, max: 100, value: Math.round(settings.get(key) * 100), 'data-k': key,
    oninput: (e) => settings.set(key, e.target.value / 100), onchange: () => audio?.sfx('click') }));
  function render() {
    const L = ACTION_LABEL[getLang()];
    fill(root,
      h('h2', {}, t('set.title')),
      slider('master', t('set.master')), slider('music', t('set.music')), slider('sfx', t('set.sfx')),
      h('div', { class: 'row' },
        h('select', { 'data-k': 'lang', onchange: (e) => { settings.set('lang', e.target.value); } },
          h('option', { value: 'vi', selected: settings.get('lang') === 'vi' }, 'Tiếng Việt'), h('option', { value: 'en', selected: settings.get('lang') === 'en' }, 'English')),
        h('button', { 'data-k': 'fs', onclick: () => settings.toggleFullscreen() }, t('set.fullscreen'))),
      h('h2', {}, t('set.keys')),
      h('div', { class: 'keys' }, ACTIONS.map((a) => h('div', { class: 'kr' }, L[a], h('button', { 'data-action': a, onclick: () => { listening = a; render(); } },
        listening === a ? t('set.pressKey') : Keybinds.pretty(keys.get(a)))))),
      h('div', { class: 'row' }, h('button', { 'data-k': 'reset', onclick: () => { keys.reset(); render(); } }, t('set.reset')), onClose && h('button', { class: 'primary', 'data-k': 'close', onclick: onClose }, t('common.close'))));
  }
  render();
  root.destroy = () => window.removeEventListener('keydown', onKey, true);
  settings.onChange((k) => { if (k === 'lang') render(); });
  return root;
}
