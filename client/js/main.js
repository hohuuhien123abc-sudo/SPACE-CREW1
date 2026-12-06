import Phaser from 'phaser';
import { NetClient } from './multiplayer/NetClient.js';
import { Settings } from './systems/Settings.js';
import { Keybinds } from './systems/Keybinds.js';
import { AudioManager } from './systems/AudioManager.js';
import { GameState } from './systems/GameState.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UI } from './ui/Hud.js';
import { t } from './systems/i18n.js';
import { loadingScreen, loginScreen, mainMenu, settingsScreen, multiplayerScreen, createRoomScreen, lobbyScreen, profileScreen, friendsScreen, inviteBanner, hideUI } from './ui/screens.js';

const settings = new Settings(), keys = new Keybinds(), audio = new AudioManager(settings), net = new NetClient();
let session = null; // { state, ui, untap } while a match is running

// Browsers only allow audio after a user gesture.
window.addEventListener('pointerdown', () => { if (audio.unlock() && !session) audio.playMusic('menu'); });
window.addEventListener('keydown', () => audio.unlock());

const loading = loadingScreen();
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'game', backgroundColor: '#0b1026', scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } }, scene: [PreloadScene, GameScene] });
game.registry.set('progress', (p) => loading.set(p));
game.registry.set('onReady', () => boot());

async function boot() { (await net.restore()) ? toMenu() : loginScreen(net, toMenu); }

async function toMenu() {
  if (!net.socket) {
    try { await net.connect(); wireNet(); } catch { net.token = null; localStorage.removeItem('sc_token'); return loginScreen(net, toMenu); }
  }
  mainMenu(net, {
    onPlay: toMultiplayer, onProfile: () => profileScreen(net, toMenu), onFriends: () => friendsScreen(net, toMenu),
    onSettings: () => settingsScreen({ settings, keys, audio }, toMenu), onLogout: async () => { await net.logout(); loginScreen(net, toMenu); },
  });
}
const toMultiplayer = () => multiplayerScreen(net, { onRoom: toLobby, onCreate: () => createRoomScreen(net, { onRoom: toLobby, onBack: toMultiplayer }), onBack: toMenu });
const toLobby = (r) => lobbyScreen(net, r, toMenu);

let wired = false;
function wireNet() {
  if (wired) return; wired = true;
  net.on('room:invite', (inv) => inviteBanner(inv.from, inv.code, async (code) => { const r = await net.call('room:join', { code }); if (r.ok) toLobby(r); }));
  net.on('auth:kicked', () => { net.disconnect(); wired = false; session && endGame(true); loginScreen(net, toMenu); });
  net.on('game:snapshot', startGame);
  net.on('game:ended', () => endGame());
}

function makeActions(ui) {
  const run = async (p) => { const r = await p; if (!r.ok) ui.error(r.error); return r; };
  return {
    use: (itemId) => run(net.call('game:use', { itemId })), craft: (recipeId) => run(net.call('game:craft', { recipeId })), travel: (to) => run(net.call('game:travel', { to })),
    take: (itemId) => run(net.call('game:interact', { targetId: 'storage_locker', itemId })),
    input: async (puzzleId, value) => { const r = await run(net.call('game:puzzleInput', { puzzleId, value })); if (r.ok && r.correct === false) { ui.audio?.sfx('error'); ui.toast('warn', '✖'); } },
    chat: (text) => net.call('room:chat', { text }),
    quit: async () => { const host = net.lastRoom?.hostId === net.user.id; await net.call(host ? 'room:endGame' : 'room:leave'); if (!host) endGame(true); },
    backToLobby: async () => {
      if (net.lastRoom?.hostId === net.user.id) await net.call('room:endGame');
      else { const el = document.querySelector('[data-k=wait]'); if (el) el.textContent = t('res.wait'); }
    },
    modalClosed: () => {},
  };
}

function startGame(snap) {
  if (session) { session.state.load(snap); return; } // reconnect: the server resent the full state
  hideUI(); audio.stopMusic();
  const state = new GameState(net.user.id); state.load(snap);
  const ui = new UI({ state, keys, settings, audio, actions: null }); ui.actions = makeActions(ui);
  const untap = net.tap((ev, p) => {
    if (ev === 'room:chat') ui.chatLine(p);
    else if (ev === 'net:down') ui.setBanner(t('conn.lost'));
    else if (ev === 'net:up') { ui.setBanner(null); ui.toast('good', t('conn.back')); }
    else state.apply(ev, p);
  });
  session = { state, ui, untap };
  game.scene.start('Game', { state, net, ui, keys, audio, settings });
}

function endGame(toMenuOnly = false) {
  if (!session) return;
  session.untap(); session.ui.destroy(); session = null; game.scene.stop('Game'); audio.playMusic('menu');
  if (!toMenuOnly && net.lastRoom && net.socket) lobbyScreen(net, { room: net.lastRoom, chat: [] }, toMenu); else toMenu();
}
