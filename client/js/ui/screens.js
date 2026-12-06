import { CHARACTERS } from '../../../shared/characters.js';
import { MODES } from '../../../shared/constants.js';
import { MISSION_IDS, QUEST_MAP } from '../../../shared/quests.js';
import { ACHIEVEMENTS, OUTFITS } from '../../../shared/achievements.js';
import { expForLevel } from '../../../shared/progression.js';
import { h, fill } from './dom.js';
import { achievementIcon } from '../characters/TextureFactory.js';
import { settingsPanel } from './SettingsPanel.js';
import { t, tn, errText, onLang } from '../systems/i18n.js';

// DOM screens (pre-game): Loading, Login/Register, Main Menu, Multiplayer, Create Room, Lobby, Profile, Friends, Settings.
const root = () => document.getElementById('ui');
let offLang = null;
// Every screen is a function re-run on language change so text updates live.
function screen(render) {
  offLang?.(); const run = () => { const n = render(); root().replaceChildren(n); return n; };
  offLang = onLang(run); return run();
}
export function hideUI() { offLang?.(); offLang = null; root().replaceChildren(); }

export function loadingScreen() {
  const bar = h('i', { style: { display: 'block', height: '100%', width: '0%', background: 'var(--accent)', borderRadius: '8px', transition: 'width .2s' } });
  root().replaceChildren(h('div', { class: 'panel', 'data-screen': 'loading' }, h('h1', {}, 'SPACE CREW'), h('p', { class: 'muted' }, t('loading')), h('div', { class: 'bar', style: { height: '14px' } }, bar)));
  return { set: (p) => { bar.style.width = `${Math.round(p * 100)}%`; } };
}

export function loginScreen(net, onDone) {
  return screen(() => {
    const err = h('div', { class: 'error', 'data-k': 'err' });
    const u = h('input', { 'data-k': 'user', placeholder: t('login.user'), autocomplete: 'username' }), p = h('input', { 'data-k': 'pass', type: 'password', placeholder: t('login.pass'), autocomplete: 'current-password' });
    const run = (fn) => async () => { const r = await fn(u.value.trim(), p.value); if (!r.ok) { err.textContent = errText(r.error); return; } onDone(); };
    return h('div', { class: 'panel', 'data-screen': 'login' }, h('h1', {}, 'SPACE CREW'), h('p', { class: 'muted' }, t('login.title')), u, p, err,
      h('div', { class: 'row' }, h('button', { class: 'primary', 'data-k': 'login', onclick: run((a, b) => net.login(a, b)) }, t('login.login')), h('button', { 'data-k': 'register', onclick: run((a, b) => net.register(a, b)) }, t('login.register'))));
  });
}

export function mainMenu(net, { onPlay, onProfile, onFriends, onSettings, onLogout }) {
  return screen(() => h('div', { class: 'panel', 'data-screen': 'menu' }, h('h1', {}, 'SPACE CREW'), h('p', { class: 'muted' }, `${t('menu.hello')}, ${net.user.username}`),
    h('div', { class: 'row', style: { flexDirection: 'column', alignItems: 'stretch' } },
      h('button', { class: 'primary', 'data-k': 'play', onclick: onPlay }, t('menu.play')), h('button', { 'data-k': 'profile', onclick: onProfile }, t('menu.profile')),
      h('button', { 'data-k': 'friends', onclick: onFriends }, t('menu.friends')), h('button', { 'data-k': 'settings', onclick: onSettings }, t('menu.settings')), h('button', { 'data-k': 'logout', onclick: onLogout }, t('menu.logout')))));
}

export function settingsScreen(ctx, onBack) {
  return screen(() => h('div', { 'data-screen': 'settings' }, settingsPanel({ settings: ctx.settings, keys: ctx.keys, audio: ctx.audio, onClose: onBack })));
}

export function multiplayerScreen(net, { onRoom, onCreate, onBack }) {
  return screen(() => {
    const err = h('div', { class: 'error', 'data-k': 'err' }), list = h('div', { class: 'muted', 'data-k': 'list' }, t('mp.loading')), code = h('input', { 'data-k': 'code', maxlength: 6, placeholder: t('mp.codePh') });
    const enter = (r) => (r.ok ? onRoom(r) : (err.textContent = errText(r.error)));
    const refresh = async () => {
      const r = await net.call('room:list');
      if (!r.ok || !r.rooms.length) return fill(list, t('mp.none'));
      fill(list, r.rooms.map((room) => h('button', { 'data-room': room.code, onclick: async () => enter(await net.call('room:join', { code: room.code })) }, `${room.name} — ${room.players}/${room.maxPlayers} · ${room.mode} (${room.code})`)));
    };
    setTimeout(refresh, 0);
    return h('div', { class: 'panel', 'data-screen': 'multiplayer' }, h('h2', {}, t('mp.title')),
      h('div', { class: 'row' }, h('button', { class: 'primary', 'data-k': 'create', onclick: onCreate }, t('mp.create')), h('button', { 'data-k': 'quick', onclick: async () => enter(await net.call('room:quick')) }, t('mp.quick'))),
      h('div', { class: 'row' }, code, h('button', { 'data-k': 'join', onclick: async () => enter(await net.call('room:join', { code: code.value })) }, t('mp.join'))), err,
      h('h2', {}, t('mp.public')), list, h('div', { class: 'row' }, h('button', { 'data-k': 'refresh', onclick: refresh }, t('mp.refresh')), h('button', { 'data-k': 'back', onclick: onBack }, t('common.back'))));
  });
}

export function createRoomScreen(net, { onRoom, onBack }) {
  return screen(() => {
    const err = h('div', { class: 'error', 'data-k': 'err' });
    const name = h('input', { 'data-k': 'name', maxlength: 24, value: `${net.user.username}'s room` });
    const pub = h('input', { 'data-k': 'public', type: 'checkbox', checked: true, style: { width: 'auto' } });
    const mode = h('select', { 'data-k': 'mode' }, Object.entries(MODES).map(([m, c]) => h('option', { value: m, disabled: !c.playable }, t(`mode.${m}`))));
    const mission = h('select', { 'data-k': 'mission', style: { display: 'none' } }, MISSION_IDS.map((id) => h('option', { value: id }, tn(QUEST_MAP[id].name))));
    mode.onchange = () => { mission.style.display = mode.value === 'mission' ? 'block' : 'none'; };
    return h('div', { class: 'panel', 'data-screen': 'create' }, h('h2', {}, t('create.title')), h('label', {}, t('create.name'), name), h('label', {}, t('create.public'), ' ', pub),
      h('label', {}, t('create.mode'), mode), mission, err,
      h('div', { class: 'row' }, h('button', { class: 'primary', 'data-k': 'go', onclick: async () => { const r = await net.call('room:create', { name: name.value, isPublic: pub.checked, mode: mode.value, missionId: mode.value === 'mission' ? mission.value : null });
        r.ok ? onRoom(r) : (err.textContent = errText(r.error)); } }, t('create.go')), h('button', { 'data-k': 'back', onclick: onBack }, t('common.back'))));
  });
}

export function lobbyScreen(net, initial, onLeave) {
  let room = initial.room; const chat = [...(initial.chat ?? [])]; let friends = [];
  const inviteSel = h('select', { 'data-k': 'invite-sel' }), err = h('div', { class: 'error', 'data-k': 'err' });
  net.api('/friends').then((r) => { friends = r.ok ? r.friends.filter((f) => f.online) : []; draw(); });
  const me = () => room.members.find((m) => m.userId === net.user.id);
  const say = (e) => { err.textContent = e.ok ? '' : errText(e.error); };
  const node = h('div', { 'data-screen': 'lobby' });
  function draw() {
    const isHost = room.hostId === net.user.id, m = me();
    fill(inviteSel, friends.map((f) => h('option', { value: f.id }, f.username)));
    const body = h('div', { class: 'panel' }, h('h2', {}, room.name), h('div', { class: 'muted' }, `${t('lobby.room')}: `, h('b', { 'data-k': 'code' }, room.code), ` · ${t('lobby.mode')}: ${room.mode}${room.missionId ? ` (${tn(QUEST_MAP[room.missionId]?.name)})` : ''}`),
      h('div', {}, room.members.map((x) => h('div', { class: 'member', 'data-member': x.username }, `${x.isHost ? '★ ' : ''}${x.username} — ${x.character ? CHARACTERS[x.character].name : '…'}${x.connected ? '' : ` (${t('lobby.offline')})`}`, h('span', {}, x.ready || x.isHost ? t('lobby.readyTag') : '…')))),
      h('div', { class: 'muted' }, t('lobby.pick')),
      h('div', { class: 'chars row', 'data-k': 'chars' }, Object.values(CHARACTERS).map((c) => h('button', { 'data-char': c.id, class: m?.character === c.id ? 'sel' : '', style: { borderLeftColor: c.color }, onclick: async () => say(await net.call('room:character', { character: c.id })) }, `${c.name} · ${c.role}`))), err,
      h('div', { class: 'row' }, !isHost && h('button', { 'data-k': 'ready', onclick: async () => say(await net.call('room:ready', { ready: !m?.ready })) }, m?.ready ? t('lobby.unready') : t('lobby.ready')),
        isHost && h('button', { class: 'primary', 'data-k': 'start', onclick: async () => say(await net.call('room:start')) }, t('lobby.start')),
        h('button', { 'data-k': 'leave', onclick: async () => { await net.call('room:leave'); cleanup(); onLeave(); } }, t('lobby.leave'))),
      friends.length > 0 && h('div', { class: 'row' }, inviteSel, h('button', { 'data-k': 'invite', onclick: async () => { const r = await net.call('friends:invite', { userId: inviteSel.value }); say(r); } }, t('lobby.invite'))),
      h('div', { class: 'chat', 'data-k': 'chat', style: { height: '110px', overflow: 'auto', background: '#0e1432', borderRadius: '10px', padding: '8px' } }, chat.map((c) => h('div', {}, `${c.username}: ${c.text}`))),
      h('input', { 'data-k': 'msg', maxlength: 200, placeholder: t('lobby.chatPh'), onkeydown: async (e) => { if (e.key === 'Enter' && e.target.value.trim()) { const text = e.target.value; e.target.value = ''; await net.call('room:chat', { text }); } } }));
    node.replaceChildren(body);
  }
  const cleanup = () => { net.off('room:update'); net.off('room:chat'); offLang?.(); };
  net.on('room:update', (r) => { room = r; draw(); });
  net.on('room:chat', (c) => { chat.push(c); draw(); const el = node.querySelector('[data-k=chat]'); if (el) el.scrollTop = 1e9; });
  offLang?.(); offLang = onLang(draw); draw(); root().replaceChildren(node);
  return { node, cleanup };
}

export function profileScreen(net, onBack) {
  const node = h('div', { 'data-screen': 'profile' }); let prof = null, ach = [];
  const draw = () => {
    if (!prof) return fill(node, h('div', { class: 'panel' }, t('loading')));
    const next = expForLevel(prof.level + 1), err = h('div', { class: 'error', 'data-k': 'err' });
    fill(node, h('div', { class: 'panel' }, h('h2', {}, `${prof.username} — ${t('profile.level')} ${prof.level}`), h('p', { class: 'muted', 'data-k': 'exp' }, `EXP ${prof.exp} / ${next}`),
      h('h2', {}, t('profile.outfit')), h('div', { class: 'row' }, Object.values(OUTFITS).map((o) => h('button', { 'data-outfit': o.id, class: prof.outfit === o.id ? 'sel' : '', disabled: o.level > prof.level, title: o.level > prof.level ? `${t('profile.locked')} ${o.level}` : '',
        onclick: async () => { const r = await net.api('/me', { method: 'PATCH', body: { outfit: o.id } }); if (r.ok) { prof = { ...prof, ...r.profile }; draw(); } else err.textContent = errText(r.error); } }, `${tn(o.name)}${o.level > prof.level ? ` (Lv ${o.level})` : ''}`))), err,
      h('h2', {}, `${t('profile.ach')} (${ach.length}/${Object.keys(ACHIEVEMENTS).length})`),
      h('div', {}, Object.values(ACHIEVEMENTS).map((a) => { const got = ach.find((x) => x.id === a.id);
        return h('div', { class: `member${got ? '' : ' locked'}`, 'data-ach': a.id, style: { opacity: got ? 1 : 0.5 } }, h('span', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, achievementIcon(a, 36, !got), tn(a.name)),
          h('span', { class: 'muted' }, got ? got.unlockedAt.slice(0, 10) : t('prof.locked'))); })),
      h('button', { 'data-k': 'back', onclick: () => { offLang?.(); onBack(); } }, t('common.back'))));
  };
  Promise.all([net.api('/me'), net.api('/me/achievements')]).then(([m, a]) => { prof = m.profile; ach = a.achievements ?? []; draw(); });
  offLang?.(); offLang = onLang(draw); draw(); root().replaceChildren(node); return node;
}

export function friendsScreen(net, onBack) {
  const node = h('div', { 'data-screen': 'friends' }); let data = { friends: [], incoming: [], outgoing: [] }; let msg = '';
  const load = async () => { const r = await net.api('/friends'); if (r.ok) data = r; draw(); };
  const act = (p, opts) => async () => { const r = await net.api(p, opts); msg = r.ok ? '' : errText(r.error); await load(); };
  const draw = () => {
    const input = h('input', { 'data-k': 'name', placeholder: t('friends.ph'), maxlength: 20 });
    fill(node, h('div', { class: 'panel' }, h('h2', {}, t('friends.title')),
      h('div', { class: 'row' }, input, h('button', { class: 'primary', 'data-k': 'add', onclick: async () => { const r = await net.api('/friends/request', { method: 'POST', body: { username: input.value } }); msg = r.ok ? t('friends.sent') : errText(r.error); await load(); } }, t('friends.add'))),
      h('div', { class: 'error', 'data-k': 'err' }, msg),
      data.incoming.length > 0 && h('div', {}, h('h2', {}, t('friends.incoming')), data.incoming.map((f) => h('div', { class: 'member', 'data-in': f.username }, f.username,
        h('span', {}, h('button', { 'data-accept': f.id, onclick: act('/friends/accept', { method: 'POST', body: { userId: f.id } }) }, t('friends.accept')), h('button', { onclick: act(`/friends/${f.id}`, { method: 'DELETE' }) }, t('friends.decline')))))),
      h('div', {}, data.friends.length ? data.friends.map((f) => h('div', { class: 'member', 'data-friend': f.username }, `${f.username} (Lv ${f.level}) ${f.online ? `● ${t('friends.online')}` : ''}`, h('button', { onclick: act(`/friends/${f.id}`, { method: 'DELETE' }) }, t('friends.remove')))) : h('div', { class: 'muted' }, t('friends.none'))),
      h('button', { 'data-k': 'back', onclick: () => { offLang?.(); onBack(); } }, t('common.back'))));
  };
  offLang?.(); offLang = onLang(draw); draw(); root().replaceChildren(node); load(); return node;
}

// Small banner for room invitations from friends.
export function inviteBanner(from, code, onAccept) {
  const n = h('div', { class: 'toast good', style: { position: 'fixed', top: '14px', right: '14px', pointerEvents: 'auto', zIndex: 30 }, 'data-k': 'invite-banner' }, `${from} ${t('toast.invite')} `, h('button', { onclick: () => { n.remove(); onAccept(code); } }, t('mp.join')));
  document.body.append(n); setTimeout(() => n.remove(), 15000); return n;
}
