import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import type {
  ClientToServerMessage,
  PublicRaceRoomSummary,
  RacePowerUpKind,
  RaceRoomSnapshot,
  RaceStatus,
  RunnerTelemetryPayload,
  ServerToClientMessage,
} from './src/game/raceTypes.ts';
import type { SkinId } from './src/game/skins.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_PLAYERS_PER_ROOM = 4;
const MIN_PLAYERS_TO_START = 2;
const COUNTDOWN_MS = 3200;
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_SKINS = new Set<SkinId>([
  'default',
  'lab_coat',
  'sports_kit',
  'engineering',
  'kente_grad',
  'ama',
  'kwame',
  'efua',
  'kofi',
]);

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface ServerPlayer {
  id: string;
  ws: WebSocket;
  name: string;
  skin: SkinId;
  ready: boolean;
  connected: boolean;
  alive: boolean;
  hearts: number;
  score: number;
  coins: number;
  distance: number;
  placement: number | null;
  eliminatedAt: number | null;
  lastStateAt: number;
  powerUp: RacePowerUpKind;
  powerUpSeq: number;
  hitSeq: number;
}

interface ServerRoom {
  code: string;
  hostId: string;
  status: RaceStatus;
  seed: number;
  countdownEndsAt: number | null;
  startedAt: number | null;
  winnerId: string | null;
  isPublic: boolean;
  players: Map<string, ServerPlayer>;
  countdownTimer: ReturnType<typeof setTimeout> | null;
  updatedAt: number;
}

const rooms = new Map<string, ServerRoom>();
const socketPlayer = new WeakMap<WebSocket, { playerId: string; roomCode: string | null }>();
const aliveSockets = new WeakMap<WebSocket, boolean>();

function makeId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function generateSeed(): number {
  return Math.max(1, Math.floor(Math.random() * 2_147_483_646));
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Runner';
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Runner';
}

function sanitizeSkin(raw: unknown): SkinId {
  if (typeof raw === 'string' && VALID_SKINS.has(raw as SkinId)) {
    return raw as SkinId;
  }
  return 'default';
}

function sanitizeCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return cleaned.length >= 4 ? cleaned : null;
}

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizePowerUp(raw: unknown): RacePowerUpKind {
  if (raw === 'speed' || raw === 'magnet' || raw === 'freeze' || raw === 'shield' || raw === 'hoverboard') return raw;
  return null;
}

function sendJson(ws: WebSocket, payload: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getPublicRoomSummaries(): PublicRaceRoomSummary[] {
  const list: PublicRaceRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (!room.isPublic || room.status !== 'lobby') continue;
    const activePlayers = Array.from(room.players.values()).filter((p) => p.connected);
    if (activePlayers.length === 0 || activePlayers.length >= MAX_PLAYERS_PER_ROOM) continue;
    const host = room.players.get(room.hostId);
    list.push({
      code: room.code,
      hostName: host?.name ?? activePlayers[0].name,
      playerCount: activePlayers.length,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
      status: room.status,
    });
  }
  return list.slice(0, 12);
}

function toSnapshot(room: ServerRoom): RaceRoomSnapshot {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    seed: room.seed,
    countdownEndsAt: room.countdownEndsAt,
    startedAt: room.startedAt,
    winnerId: room.winnerId,
    maxPlayers: MAX_PLAYERS_PER_ROOM,
    isPublic: room.isPublic,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      skin: p.skin,
      ready: p.ready,
      connected: p.connected,
      alive: p.alive,
      hearts: p.hearts,
      score: p.score,
      coins: p.coins,
      distance: p.distance,
      placement: p.placement,
    })),
  };
}

function broadcastRoomState(room: ServerRoom): void {
  room.updatedAt = Date.now();
  const msg: ServerToClientMessage = { type: 'room_state', room: toSnapshot(room) };
  const raw = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(raw);
    }
  }
}

function broadcastToPeers(room: ServerRoom, excludeId: string, msg: ServerToClientMessage): void {
  const raw = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (p.id !== excludeId && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(raw);
    }
  }
}

function finalizeRaceIfDecided(room: ServerRoom): void {
  if (room.status !== 'racing') return;

  const list = Array.from(room.players.values());
  const alivePlayers = list.filter((p) => p.alive && p.connected);
  const connectedPlayers = list.filter((p) => p.connected);

  if (alivePlayers.length <= 1 || connectedPlayers.length <= 1) {
    // Rank alive players ahead of eliminated players (by distance, then score)
    const ranked = [...list].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if (!a.alive && !b.alive) {
        if ((a.eliminatedAt ?? 0) !== (b.eliminatedAt ?? 0)) {
          return (b.eliminatedAt ?? 0) - (a.eliminatedAt ?? 0);
        }
      }
      if (b.distance !== a.distance) return b.distance - a.distance;
      return b.score - a.score;
    });

    ranked.forEach((p, idx) => {
      p.placement = idx + 1;
    });

    room.status = 'finished';
    room.winnerId = ranked[0]?.id ?? null;
    room.countdownEndsAt = null;
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    broadcastRoomState(room);
  }
}

function removePlayerFromCurrentRoom(ws: WebSocket): void {
  const meta = socketPlayer.get(ws);
  if (!meta || !meta.roomCode) return;

  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const player = room.players.get(meta.playerId);
  if (!player) return;

  if (room.status === 'racing' || room.status === 'finished') {
    player.connected = false;
    if (player.alive) {
      player.alive = false;
      player.eliminatedAt = Date.now();
    }
  } else {
    room.players.delete(meta.playerId);
  }

  const remainingConnected = Array.from(room.players.values()).filter((p) => p.connected);
  if (remainingConnected.length === 0) {
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    rooms.delete(room.code);
    return;
  }

  if (!room.players.get(room.hostId)?.connected) {
    room.hostId = remainingConnected[0].id;
  }

  if (room.status === 'countdown' && remainingConnected.length < MIN_PLAYERS_TO_START) {
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    room.status = 'lobby';
    room.countdownEndsAt = null;
  } else if (room.status === 'racing') {
    finalizeRaceIfDecided(room);
  }

  broadcastRoomState(room);
}

function handleMessage(ws: WebSocket, rawText: string): void {
  const meta = socketPlayer.get(ws);
  if (!meta) return;

  let msg: ClientToServerMessage;
  try {
    msg = JSON.parse(rawText) as ClientToServerMessage;
  } catch {
    sendJson(ws, { type: 'error', message: 'Invalid message format.' });
    return;
  }

  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'list_public_rooms') {
    sendJson(ws, { type: 'public_rooms', rooms: getPublicRoomSummaries() });
    return;
  }

  if (msg.type === 'quick_match') {
    removePlayerFromCurrentRoom(ws);
    // Find an open public lobby with space
    let targetRoom: ServerRoom | null = null;
    for (const r of rooms.values()) {
      if (!r.isPublic || r.status !== 'lobby') continue;
      const activeCount = Array.from(r.players.values()).filter((p) => p.connected).length;
      if (activeCount > 0 && activeCount < MAX_PLAYERS_PER_ROOM) {
        targetRoom = r;
        break;
      }
    }
    const player: ServerPlayer = {
      id: meta.playerId,
      ws,
      name: sanitizeName(msg.name),
      skin: sanitizeSkin(msg.skin),
      ready: true,
      connected: true,
      alive: true,
      hearts: 3,
      score: 0,
      coins: 0,
      distance: 0,
      placement: null,
      eliminatedAt: null,
      lastStateAt: 0,
      powerUp: null,
      powerUpSeq: 0,
      hitSeq: 0,
    };
    if (targetRoom) {
      targetRoom.players.set(player.id, player);
      meta.roomCode = targetRoom.code;
      broadcastRoomState(targetRoom);
      return;
    }
    const code = generateRoomCode();
    const room: ServerRoom = {
      code,
      hostId: player.id,
      status: 'lobby',
      seed: generateSeed(),
      countdownEndsAt: null,
      startedAt: null,
      winnerId: null,
      isPublic: true,
      players: new Map([[player.id, player]]),
      countdownTimer: null,
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    meta.roomCode = code;
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'create_room') {
    removePlayerFromCurrentRoom(ws);
    const code = generateRoomCode();
    const player: ServerPlayer = {
      id: meta.playerId,
      ws,
      name: sanitizeName(msg.name),
      skin: sanitizeSkin(msg.skin),
      ready: true,
      connected: true,
      alive: true,
      hearts: 3,
      score: 0,
      coins: 0,
      distance: 0,
      placement: null,
      eliminatedAt: null,
      lastStateAt: 0,
      powerUp: null,
      powerUpSeq: 0,
      hitSeq: 0,
    };
    const room: ServerRoom = {
      code,
      hostId: player.id,
      status: 'lobby',
      seed: generateSeed(),
      countdownEndsAt: null,
      startedAt: null,
      winnerId: null,
      isPublic: Boolean(msg.isPublic),
      players: new Map([[player.id, player]]),
      countdownTimer: null,
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    meta.roomCode = code;
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'join_room') {
    const code = sanitizeCode(msg.code);
    if (!code) {
      sendJson(ws, { type: 'error', message: 'Enter a valid 5-character room code.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      sendJson(ws, { type: 'error', message: `Room ${code} was not found.` });
      return;
    }
    if (room.status !== 'lobby') {
      sendJson(ws, { type: 'error', message: 'That race is already underway.' });
      return;
    }
    const activeCount = Array.from(room.players.values()).filter((p) => p.connected).length;
    if (activeCount >= MAX_PLAYERS_PER_ROOM) {
      sendJson(ws, { type: 'error', message: `Room ${code} is full (max ${MAX_PLAYERS_PER_ROOM} players).` });
      return;
    }

    removePlayerFromCurrentRoom(ws);
    const player: ServerPlayer = {
      id: meta.playerId,
      ws,
      name: sanitizeName(msg.name),
      skin: sanitizeSkin(msg.skin),
      ready: true,
      connected: true,
      alive: true,
      hearts: 3,
      score: 0,
      coins: 0,
      distance: 0,
      placement: null,
      eliminatedAt: null,
      lastStateAt: 0,
      powerUp: null,
      powerUpSeq: 0,
      hitSeq: 0,
    };
    room.players.set(player.id, player);
    meta.roomCode = room.code;
    broadcastRoomState(room);
    return;
  }

  if (!meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const player = room.players.get(meta.playerId);
  if (!player) return;

  if (msg.type === 'update_profile') {
    if (room.status === 'lobby') {
      player.name = sanitizeName(msg.name);
      player.skin = sanitizeSkin(msg.skin);
      broadcastRoomState(room);
    }
    return;
  }

  if (msg.type === 'set_ready') {
    if (room.status === 'lobby') {
      player.ready = Boolean(msg.ready);
      broadcastRoomState(room);
    }
    return;
  }

  if (msg.type === 'start_race') {
    if (room.hostId !== player.id) return;
    if (room.status !== 'lobby') return;

    const connected = Array.from(room.players.values()).filter((p) => p.connected);
    if (connected.length < MIN_PLAYERS_TO_START) {
      sendJson(ws, { type: 'error', message: 'Wait for at least 1 other player to join!' });
      return;
    }
    player.ready = true;
    const allReady = connected.every((p) => p.ready);
    if (!allReady) {
      sendJson(ws, { type: 'error', message: 'Every racer must tap Ready first.' });
      return;
    }

    room.seed = generateSeed();
    room.status = 'countdown';
    room.winnerId = null;
    room.countdownEndsAt = Date.now() + COUNTDOWN_MS;
    room.startedAt = null;

    for (const p of room.players.values()) {
      p.alive = p.connected;
      p.hearts = 3;
      p.score = 0;
      p.coins = 0;
      p.distance = 0;
      p.placement = null;
      p.eliminatedAt = null;
      p.powerUp = null;
      p.powerUpSeq = 0;
      p.hitSeq = 0;
    }

    broadcastRoomState(room);

    if (room.countdownTimer) clearTimeout(room.countdownTimer);
    room.countdownTimer = setTimeout(() => {
      room.countdownTimer = null;
      if (room.status !== 'countdown') return;
      room.status = 'racing';
      room.startedAt = Date.now();
      room.countdownEndsAt = null;
      broadcastRoomState(room);
    }, COUNTDOWN_MS);
    return;
  }

  if (msg.type === 'runner_state') {
    if (room.status !== 'racing' || !msg.state) return;
    const now = Date.now();
    // Light rate limit (~35Hz max) to keep network smooth
    if (now - player.lastStateAt < 28) return;
    player.lastStateAt = now;

    const safeState: RunnerTelemetryPayload = {
      x: clampNum(msg.state.x, -4.5, 4.5, 0),
      y: clampNum(msg.state.y, 0, 7, 0),
      sliding: Boolean(msg.state.sliding),
      distance: clampNum(msg.state.distance, 0, 1_000_000, player.distance),
      score: Math.floor(clampNum(msg.state.score, 0, 10_000_000, player.score)),
      coins: Math.floor(clampNum(msg.state.coins, 0, 100_000, player.coins)),
      hearts: Math.floor(clampNum(msg.state.hearts, 0, 3, player.hearts)),
      alive: Boolean(msg.state.alive),
      powerUp: sanitizePowerUp(msg.state.powerUp),
      powerUpSeq: Math.floor(clampNum(msg.state.powerUpSeq, 0, 10_000, player.powerUpSeq)),
      hitSeq: Math.floor(clampNum(msg.state.hitSeq, 0, 10_000, player.hitSeq)),
    };

    player.distance = safeState.distance;
    player.score = safeState.score;
    player.coins = safeState.coins;
    player.hearts = safeState.hearts;
    player.powerUp = safeState.powerUp;
    player.powerUpSeq = safeState.powerUpSeq;
    player.hitSeq = safeState.hitSeq;

    broadcastToPeers(room, player.id, {
      type: 'runner_update',
      runner: { id: player.id, ...safeState },
    });
    return;
  }

  if (msg.type === 'player_eliminated') {
    if (room.status !== 'racing') return;
    if (!player.alive) return;
    player.alive = false;
    player.hearts = 0;
    player.score = Math.floor(clampNum(msg.score, 0, 10_000_000, player.score));
    player.coins = Math.floor(clampNum(msg.coins, 0, 100_000, player.coins));
    player.distance = clampNum(msg.distance, 0, 1_000_000, player.distance);
    player.eliminatedAt = Date.now();

    broadcastToPeers(room, player.id, {
      type: 'runner_update',
      runner: {
        id: player.id,
        x: 0,
        y: 0,
        sliding: false,
        distance: player.distance,
        score: player.score,
        coins: player.coins,
        hearts: 0,
        alive: false,
        powerUp: null,
        powerUpSeq: player.powerUpSeq,
        hitSeq: player.hitSeq,
      },
    });

    finalizeRaceIfDecided(room);
    if (room.status === 'racing') {
      broadcastRoomState(room);
    }
    return;
  }

  if (msg.type === 'rematch') {
    if (room.status !== 'finished') return;
    room.status = 'lobby';
    room.seed = generateSeed();
    room.winnerId = null;
    room.countdownEndsAt = null;
    room.startedAt = null;
    for (const [pid, p] of room.players.entries()) {
      if (!p.connected) {
        room.players.delete(pid);
      } else {
        p.ready = true;
        p.alive = true;
        p.hearts = 3;
        p.score = 0;
        p.coins = 0;
        p.distance = 0;
        p.placement = null;
        p.eliminatedAt = null;
      }
    }
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'leave_room') {
    removePlayerFromCurrentRoom(ws);
  }
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/race', maxPayload: 4096 });

  wss.on('connection', (ws) => {
    const playerId = makeId('r');
    socketPlayer.set(ws, { playerId, roomCode: null });
    aliveSockets.set(ws, true);
    sendJson(ws, { type: 'welcome', playerId });

    ws.on('pong', () => {
      aliveSockets.set(ws, true);
    });

    ws.on('message', (data) => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      handleMessage(ws, text);
    });

    ws.on('close', () => {
      removePlayerFromCurrentRoom(ws);
    });

    ws.on('error', () => {
      removePlayerFromCurrentRoom(ws);
    });
  });

  // Prune dead sockets & stale rooms periodically
  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (aliveSockets.get(ws) === false) {
        ws.terminate();
        return;
      }
      aliveSockets.set(ws, false);
      ws.ping();
    });

    const staleBefore = Date.now() - 15 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.updatedAt < staleBefore) {
        if (room.countdownTimer) clearTimeout(room.countdownTimer);
        rooms.delete(code);
      }
    }
  }, 30_000);

  server.on('close', () => clearInterval(heartbeat));

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Runner server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
