import { io } from 'socket.io-client';

// Thin wrapper over REST auth + Socket.IO. All game rules live on the server.
export class NetClient {
  constructor() { this.token = localStorage.getItem('sc_token'); this.user = null; this.socket = null; this.listeners = new Map(); this.taps = new Set(); this.lastRoom = null; }

  async api(path, { method = 'GET', body } = {}) {
    const res = await fetch(`/api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return res.json().catch(() => ({ ok: false, error: 'BAD_RESPONSE' }));
  }
  async register(username, password) { return this.afterAuth(await this.api('/auth/register', { method: 'POST', body: { username, password } })); }
  async login(username, password) { return this.afterAuth(await this.api('/auth/login', { method: 'POST', body: { username, password } })); }
  afterAuth(r) { if (r.ok) { this.token = r.token; this.user = r.user; localStorage.setItem('sc_token', r.token); } return r; }
  async restore() { if (!this.token) return false; const r = await this.api('/me'); if (r.ok) { this.user = { id: r.profile.id, username: r.profile.username }; return true; } this.token = null; localStorage.removeItem('sc_token'); return false; }
  async logout() { await this.api('/auth/logout', { method: 'POST' }); this.disconnect(); this.token = null; this.user = null; localStorage.removeItem('sc_token'); }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket = io({ auth: { token: this.token } });
      this.socket.once('connect', () => resolve());
      this.socket.once('connect_error', (e) => { if (!this.everConnected) reject(e); });
      this.socket.on('connect', () => { if (this.everConnected) this.dispatch('net:up'); this.everConnected = true; });
      this.socket.on('disconnect', () => this.dispatch('net:down'));
      this.socket.onAny((ev, payload) => this.dispatch(ev, payload));
    });
  }
  dispatch(ev, payload) {
    if (ev === 'room:update') this.lastRoom = payload;
    (this.listeners.get(ev) ?? []).forEach((f) => f(payload)); this.taps.forEach((f) => f(ev, payload));
  }
  disconnect() { this.socket?.disconnect(); this.socket = null; this.everConnected = false; }
  on(ev, fn) { (this.listeners.get(ev) ?? this.listeners.set(ev, []).get(ev)).push(fn); }
  off(ev) { this.listeners.delete(ev); }
  tap(fn) { this.taps.add(fn); return () => this.taps.delete(fn); } // receives every event
  call(ev, payload = {}) { return new Promise((res) => this.socket.timeout(5000).emit(ev, payload, (err, r) => res(err ? { ok: false, error: 'TIMEOUT' } : r))); }
  send(ev, payload) { this.socket?.volatile.emit(ev, payload); } // fire-and-forget (movement)
}
