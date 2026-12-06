import crypto from 'node:crypto';
import { CHARACTERS } from '../../shared/characters.js';
import { CHAT_HISTORY, CHAT_MAX_LEN, LOBBY_GRACE_MS, MAX_PLAYERS, MODES, PLAYING_GRACE_MS, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, ROOM_NAME_MAX } from '../../shared/constants.js';
import { MISSION_IDS } from '../../shared/quests.js';
import { cleanText } from '../utils/validate.js';

const err = (error) => ({ ok: false, error });
const CODE_RE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

export class RoomManager {
  constructor({ now = Date.now, randomInt = crypto.randomInt, sessionFactory = null } = {}) {
    Object.assign(this, { now, randomInt, sessionFactory });
    this.rooms = new Map();
    this.userRoom = new Map();
  }
  setSessionFactory(f) { this.sessionFactory = f; }
  getRoomOf(userId) { return this.rooms.get(this.userRoom.get(userId)) ?? null; }

  generateCode() {
    for (;;) {
      let c = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) c += ROOM_CODE_ALPHABET[this.randomInt(ROOM_CODE_ALPHABET.length)];
      if (!this.rooms.has(c)) return c;
    }
  }

  createRoom(user, { name, isPublic = true, mode = 'story', missionId = null } = {}) {
    if (this.userRoom.has(user.id)) return err('ALREADY_IN_ROOM');
    if (!MODES[mode]) return err('INVALID_MODE');
    if (!MODES[mode].playable) return err('MODE_UNAVAILABLE');
    if (mode === 'mission' && !MISSION_IDS.includes(missionId)) return err('INVALID_MISSION');
    const room = { code: this.generateCode(), name: cleanText(name, ROOM_NAME_MAX) || `${user.username}'s room`, hostId: user.id, isPublic: isPublic !== false,
      mode, missionId: mode === 'mission' ? missionId : null, status: 'lobby', members: new Map(), chat: [], session: null, createdAt: this.now() };
    this.rooms.set(room.code, room);
    this.addMember(room, user);
    return { ok: true, room };
  }
  addMember(room, user) {
    room.members.set(user.id, { userId: user.id, username: user.username, outfit: user.outfit ?? 'default', character: null, ready: false, connected: true, disconnectedAt: null });
    this.userRoom.set(user.id, room.code);
  }

  join(user, code) {
    code = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!CODE_RE.test(code)) return err('INVALID_CODE');
    const room = this.rooms.get(code);
    if (!room) return err('ROOM_NOT_FOUND');
    if (room.members.has(user.id)) return { ok: true, room };
    if (this.userRoom.has(user.id)) return err('ALREADY_IN_ROOM');
    if (room.status !== 'lobby') return err('ALREADY_STARTED');
    if (room.members.size >= MAX_PLAYERS) return err('ROOM_FULL');
    this.addMember(room, user);
    return { ok: true, room };
  }

  quickJoin(user, mode) {
    if (this.userRoom.has(user.id)) return err('ALREADY_IN_ROOM');
    const open = [...this.rooms.values()].filter((r) => r.isPublic && r.status === 'lobby' && r.members.size < MAX_PLAYERS && (!mode || r.mode === mode))
      .sort((a, b) => b.members.size - a.members.size || a.createdAt - b.createdAt);
    if (!open.length) return err('NO_ROOM_AVAILABLE');
    return this.join(user, open[0].code);
  }

  listPublic() {
    return [...this.rooms.values()].filter((r) => r.isPublic && r.status === 'lobby' && r.members.size < MAX_PLAYERS)
      .map((r) => ({ code: r.code, name: r.name, mode: r.mode, players: r.members.size, maxPlayers: MAX_PLAYERS, host: r.members.get(r.hostId)?.username }));
  }

  publicView(room) {
    return { code: room.code, name: room.name, hostId: room.hostId, isPublic: room.isPublic, mode: room.mode, missionId: room.missionId, status: room.status, maxPlayers: MAX_PLAYERS,
      members: [...room.members.values()].map((m) => ({ userId: m.userId, username: m.username, outfit: m.outfit, character: m.character, ready: m.ready, connected: m.connected, isHost: m.userId === room.hostId })) };
  }

  chooseCharacter(userId, character) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    if (room.status !== 'lobby') return err('ALREADY_STARTED');
    if (!CHARACTERS[character]) return err('INVALID_CHARACTER');
    for (const m of room.members.values()) if (m.userId !== userId && m.character === character) return err('CHARACTER_TAKEN');
    const me = room.members.get(userId); me.character = character; me.ready = false;
    return { ok: true, room };
  }
  setReady(userId, ready) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    if (room.status !== 'lobby') return err('ALREADY_STARTED');
    const me = room.members.get(userId);
    if (!me.character) return err('NO_CHARACTER');
    me.ready = !!ready;
    return { ok: true, room };
  }

  start(userId, opts = {}) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    if (room.hostId !== userId) return err('NOT_HOST');
    if (room.status !== 'lobby') return err('ALREADY_STARTED');
    for (const m of room.members.values()) {
      if (!m.character) return err('NOT_ALL_READY');
      if (!m.connected) return err('MEMBER_DISCONNECTED');
      if (m.userId !== userId && !m.ready) return err('NOT_ALL_READY');
    }
    room.session = this.sessionFactory ? this.sessionFactory(room, opts) : null;
    room.status = 'playing';
    return { ok: true, room };
  }

  endGame(userId) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    if (room.hostId !== userId) return err('NOT_HOST');
    if (room.status !== 'playing') return err('NOT_PLAYING');
    room.status = 'lobby'; room.session = null;
    for (const m of room.members.values()) m.ready = false;
    return { ok: true, room };
  }

  leave(userId) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    room.members.delete(userId); this.userRoom.delete(userId);
    room.session?.removePlayer(userId);
    if (!room.members.size) { this.rooms.delete(room.code); return { ok: true, room, closed: true }; }
    if (room.hostId === userId) room.hostId = ([...room.members.values()].find((m) => m.connected) ?? [...room.members.values()][0]).userId;
    return { ok: true, room, closed: false };
  }

  disconnect(userId) {
    const room = this.getRoomOf(userId);
    if (!room) return null;
    const m = room.members.get(userId); m.connected = false; m.disconnectedAt = this.now();
    room.session?.setConnected(userId, false);
    return room;
  }
  reconnect(userId) {
    const room = this.getRoomOf(userId);
    if (!room) return null;
    const m = room.members.get(userId); m.connected = true; m.disconnectedAt = null;
    room.session?.setConnected(userId, true);
    return room;
  }
  // Remove members who stayed disconnected longer than the grace period.
  sweep() {
    const out = [], t = this.now();
    for (const room of [...this.rooms.values()]) {
      const grace = room.status === 'playing' ? PLAYING_GRACE_MS : LOBBY_GRACE_MS;
      for (const m of [...room.members.values()]) {
        if (!m.connected && t - m.disconnectedAt > grace) { const r = this.leave(m.userId); out.push({ userId: m.userId, room, closed: r.closed }); }
      }
    }
    return out;
  }

  chat(userId, text) {
    const room = this.getRoomOf(userId);
    if (!room) return err('NOT_IN_ROOM');
    const clean = cleanText(text, CHAT_MAX_LEN);
    if (!clean) return err('EMPTY_MESSAGE');
    const me = room.members.get(userId);
    const msg = { id: crypto.randomUUID(), userId, username: me.username, text: clean, ts: this.now() };
    room.chat.push(msg); if (room.chat.length > CHAT_HISTORY) room.chat.shift();
    return { ok: true, room, message: msg };
  }
}
