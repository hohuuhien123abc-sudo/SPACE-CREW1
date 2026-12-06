import { GameSession } from '../game/GameSession.js';
import { RateLimiter } from '../utils/RateLimiter.js';
import { isId, isPlainObject, isUuid } from '../utils/validate.js';

const BUCKETS = { move: { rate: 30, burst: 45 }, action: { rate: 8, burst: 16 }, chat: { rate: 2, burst: 5 }, room: { rate: 4, burst: 8 } };

export function attachSocketHandlers(io, { auth, rooms, progress, friends = null, logger = console, now = Date.now, limiter = new RateLimiter(now), rand = Math.random }) {
  const sockets = new Map(); // userId -> current socket
  const toRoom = (room, ev, payload) => io.to(room.code).emit(ev, payload);
  const pushRoom = (room) => toRoom(room, 'room:update', rooms.publicView(room));
  const toUser = (userId, ev, payload) => sockets.get(userId)?.emit(ev, payload);

  rooms.setSessionFactory((room, opts = {}) => new GameSession({
    roomCode: room.code, mode: room.mode, missionId: room.missionId, completedQuests: opts.completedQuests ?? [], persistence: progress, now, rand, logger,
    members: [...room.members.values()].map((m) => ({ userId: m.userId, username: m.username, character: m.character, outfit: m.outfit })),
    emit: (ev, payload, target) => (target ? toUser(target, ev, payload) : toRoom(room, ev, payload)),
  }));

  io.use(async (socket, next) => {
    try {
      const user = await auth.verifyToken(socket.handshake?.auth?.token);
      if (!user) return next(new Error('UNAUTHORIZED'));
      socket.data.user = user; next();
    } catch (e) { logger.error?.('[socket] auth error', e); next(new Error('SERVER_ERROR')); }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    const prev = sockets.get(user.id);
    sockets.set(user.id, socket);
    if (prev && prev !== socket) { prev.emit('auth:kicked', { reason: 'DUPLICATE_LOGIN' }); prev.disconnect(true); }

    const existing = rooms.reconnect(user.id);
    if (existing) {
      socket.join(existing.code);
      pushRoom(existing);
      if (existing.session) socket.emit('game:snapshot', existing.session.snapshotFor(user.id));
    }
    socket.emit('hello', { user });

    const on = (event, bucket, fn) => socket.on(event, async (payload, ack) => {
      if (typeof ack !== 'function') ack = () => {};
      if (!limiter.allow(`${socket.id}:${bucket}`, BUCKETS[bucket])) return ack({ ok: false, error: 'RATE_LIMITED' });
      if (payload === undefined) payload = {};
      if (!isPlainObject(payload)) return ack({ ok: false, error: 'BAD_REQUEST' });
      try { ack((await fn(payload)) ?? { ok: true }); } catch (e) { logger.error?.(`[socket] ${event} failed`, e); ack({ ok: false, error: 'SERVER_ERROR' }); }
    });
    // Runs fn(session) only if this user is in a running game.
    const inGame = (fn) => {
      const room = rooms.getRoomOf(user.id);
      if (!room || room.status !== 'playing' || !room.session) return { ok: false, error: 'NOT_IN_GAME' };
      return fn(room.session, room);
    };
    const roomResult = (r) => {
      if (!r.ok) return r;
      socket.join(r.room.code); pushRoom(r.room);
      return { ok: true, room: rooms.publicView(r.room), chat: r.room.chat };
    };

    // ---- lobby -----------------------------------------------------------
    const withOutfit = async () => ({ ...user, outfit: (await auth.getProfile(user.id))?.outfit ?? 'default' });
    on('room:create', 'room', async (p) => roomResult(rooms.createRoom(await withOutfit(), p)));
    on('room:join', 'room', async (p) => roomResult(rooms.join(await withOutfit(), p.code)));
    on('room:quick', 'room', async (p) => roomResult(rooms.quickJoin(await withOutfit(), typeof p.mode === 'string' ? p.mode : undefined)));
    on('friends:invite', 'room', async (p) => {
      const room = rooms.getRoomOf(user.id);
      if (!room || room.status !== 'lobby') return { ok: false, error: 'NOT_IN_LOBBY' };
      if (!isUuid(p.userId) || !friends || !(await friends.areFriends(user.id, p.userId))) return { ok: false, error: 'NOT_FRIENDS' };
      const target = sockets.get(p.userId);
      if (!target) return { ok: false, error: 'FRIEND_OFFLINE' };
      if (rooms.getRoomOf(p.userId)) return { ok: false, error: 'FRIEND_BUSY' };
      target.emit('room:invite', { from: user.username, code: room.code, name: room.name });
      return { ok: true };
    });
    on('room:list', 'room', () => ({ ok: true, rooms: rooms.listPublic() }));
    on('room:leave', 'room', () => {
      const before = rooms.getRoomOf(user.id);
      const r = rooms.leave(user.id);
      if (!r.ok) return r;
      socket.leave(before.code);
      if (!r.closed) pushRoom(r.room);
      return { ok: true };
    });
    on('room:character', 'room', (p) => { const r = rooms.chooseCharacter(user.id, p.character); if (r.ok) pushRoom(r.room); return r.ok ? { ok: true } : r; });
    on('room:ready', 'room', (p) => { const r = rooms.setReady(user.id, p.ready); if (r.ok) pushRoom(r.room); return r.ok ? { ok: true } : r; });
    on('room:chat', 'chat', (p) => {
      const r = rooms.chat(user.id, p.text);
      if (r.ok) toRoom(r.room, 'room:chat', r.message);
      return r.ok ? { ok: true } : r;
    });
    on('room:start', 'room', async () => {
      const room = rooms.getRoomOf(user.id);
      const completedQuests = room && room.hostId === user.id && room.mode === 'story' ? await progress.getStory(user.id) : [];
      const r = rooms.start(user.id, { completedQuests });
      if (!r.ok) return r;
      pushRoom(r.room);
      for (const m of r.room.members.values()) toUser(m.userId, 'game:snapshot', r.room.session.snapshotFor(m.userId));
      return { ok: true };
    });
    on('room:endGame', 'room', () => { const r = rooms.endGame(user.id); if (r.ok) { pushRoom(r.room); toRoom(r.room, 'game:ended', {}); } return r.ok ? { ok: true } : r; });

    // ---- gameplay (server validates everything) ---------------------------
    socket.on('game:move', (payload) => {
      if (!limiter.allow(`${socket.id}:move`, BUCKETS.move) || !isPlainObject(payload)) return;
      const r = inGame((s) => s.applyMove(user.id, payload));
      if (!r.ok && r.correct) socket.emit('game:correct', r.correct);
    });
    on('game:pickup', 'action', (p) => isId(p.entityId) ? inGame((s) => s.pickup(user.id, p.entityId)) : { ok: false, error: 'BAD_REQUEST' });
    on('game:interact', 'action', (p) => isId(p.targetId) ? inGame((s) => s.interact(user.id, p.targetId, { held: p.held, itemId: isId(p.itemId) ? p.itemId : undefined })) : { ok: false, error: 'BAD_REQUEST' });
    on('game:puzzleInput', 'action', (p) => isId(p.puzzleId) ? inGame((s) => s.puzzleInput(user.id, p.puzzleId, p.value)) : { ok: false, error: 'BAD_REQUEST' });
    on('game:use', 'action', (p) => isId(p.itemId) ? inGame((s) => s.useItem(user.id, p.itemId)) : { ok: false, error: 'BAD_REQUEST' });
    on('game:skill', 'action', () => inGame((s) => s.useSkill(user.id)));
    on('game:craft', 'action', (p) => isId(p.recipeId) ? inGame((s) => s.craft(user.id, p.recipeId)) : { ok: false, error: 'BAD_REQUEST' });
    on('game:travel', 'action', (p) => isId(p.to) ? inGame((s) => s.travel(user.id, p.to)) : { ok: false, error: 'BAD_REQUEST' });

    socket.on('disconnect', () => {
      if (sockets.get(user.id) !== socket) return; // replaced by a newer connection
      sockets.delete(user.id);
      limiter.clear(`${socket.id}:`);
      const room = rooms.disconnect(user.id);
      if (room) pushRoom(room);
    });
  });

  return {
    isOnline: (userId) => sockets.has(userId),
    tick(dtMs) { for (const r of rooms.rooms.values()) if (r.status === 'playing') r.session?.tick(dtMs); },
    sweep() {
      for (const c of rooms.sweep()) { if (!c.closed) pushRoom(c.room); }
      limiter.sweep();
    },
  };
}
