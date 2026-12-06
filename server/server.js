import http from 'node:http';
import { Server } from 'socket.io';
import { config } from './config/index.js';
import { createDb } from './database/db.js';
import { migrate } from './database/migrate.js';
import { AuthService } from './auth/AuthService.js';
import { ProgressService } from './game/ProgressService.js';
import { AchievementService, FriendService } from './game/SocialService.js';
import { RoomManager } from './rooms/RoomManager.js';
import { attachSocketHandlers } from './multiplayer/socketHandlers.js';
import { createApp } from './app.js';

const db = await createDb(config);
await migrate(db);
const auth = new AuthService(db, { sessionTtlDays: config.sessionTtlDays });
const progress = new ProgressService(db, { achievements: new AchievementService(db) });
const friends = new FriendService(db);
const rooms = new RoomManager();

const server = http.createServer();
const io = new Server(server, { cors: { origin: config.corsOrigin }, maxHttpBufferSize: 1e5 });
const net = attachSocketHandlers(io, { auth, rooms, progress, friends });
server.on('request', createApp({ auth, progress, friends, isOnline: net.isOnline, config }));

const tick = setInterval(() => net.tick(100), 100);
const sweep = setInterval(() => net.sweep(), 5000);
server.listen(config.port, () => console.log(`[space-crew] listening on :${config.port} (${db.dialect})`));

const shutdown = async () => { clearInterval(tick); clearInterval(sweep); io.close(); await db.close(); process.exit(0); };
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
