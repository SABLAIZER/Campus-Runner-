import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  ClientToServerMessage,
  PublicRaceRoomSummary,
  RacePlayerSummary,
  RacePowerUpKind,
  RaceRoomSnapshot,
  RaceStatus,
  RemoteRunnerUpdate,
  RunnerTelemetryPayload,
  ServerToClientMessage,
} from './raceTypes';
import type { SkinId } from './skins';

export type RaceTransport = 'ws' | 'cloud';

export interface RaceClientCallbacks {
  onWelcome?: (playerId: string) => void;
  onRoomState?: (room: RaceRoomSnapshot) => void;
  onPublicRooms?: (rooms: PublicRaceRoomSummary[]) => void;
  onRunnerUpdate?: (runner: RemoteRunnerUpdate) => void;
  onError?: (message: string, needsAuth?: boolean) => void;
  onConnectionChange?: (connected: boolean) => void;
  onTransportChange?: (transport: RaceTransport | null) => void;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RACE_ROOMS_COLLECTION = 'raceRooms';
const MAX_PLAYERS = 4;
const COUNTDOWN_MS = 3200;
const WS_CONNECT_TIMEOUT_MS = 2200;
const CLOUD_TELEMETRY_INTERVAL_MS = 450;

interface CloudRoomDoc {
  code: string;
  hostId: string;
  status: RaceStatus;
  seed: number;
  countdownEndsAt: number | null;
  startedAt: number | null;
  winnerId: string | null;
  maxPlayers: number;
  isPublic?: boolean;
  hostName?: string;
}

interface CloudPlayerDoc extends RacePlayerSummary {
  eliminatedAt: number | null;
  x: number;
  y: number;
  sliding: boolean;
  powerUp: RacePowerUpKind;
  powerUpSeq: number;
  hitSeq: number;
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

function generateSeed(): number {
  return Math.max(1, Math.floor(Math.random() * 2_147_483_646));
}

function sanitizeName(raw: string): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Runner';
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

function getVerifiedUid(): string | null {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.emailVerified) return null;
  return user.uid;
}

export class RaceAuthRequiredError extends Error {
  public readonly needsAuth = true;
  constructor(message = 'Sign in with Google to create or join live race rooms on this link.') {
    super(message);
    this.name = 'RaceAuthRequiredError';
  }
}

export class RaceClient {
  private ws: WebSocket | null = null;
  private callbacks: RaceClientCallbacks;
  private connectPromise: Promise<RaceTransport> | null = null;
  private closedManually = false;
  private transport: RaceTransport | null = null;
  private wsUnavailable = false;

  // Cloud (Firestore) fallback room state
  private cloudRoomCode: string | null = null;
  private cloudRoomData: CloudRoomDoc | null = null;
  private cloudPlayers = new Map<string, CloudPlayerDoc>();
  private unsubRoom: Unsubscribe | null = null;
  private unsubPlayers: Unsubscribe | null = null;
  private cloudCountdownTimer: number | null = null;
  private cloudLastSeed: number | null = null;
  private cloudLastStateSentAt = 0;
  private cloudLastAlive = true;
  private cloudLastHearts = 3;
  private cloudLastPowerUpSeq = 0;
  private cloudProfile: { name: string; skin: SkinId } = { name: 'Runner', skin: 'default' };
  private cloudLocalStats = {
    score: 0,
    coins: 0,
    distance: 0,
    hearts: 3,
    alive: true,
    x: 0,
    y: 0,
    sliding: false,
    powerUp: null as RacePowerUpKind,
    powerUpSeq: 0,
    hitSeq: 0,
    ready: true,
    eliminatedAt: null as number | null,
  };

  public playerId: string | null = null;

  constructor(callbacks: RaceClientCallbacks) {
    this.callbacks = callbacks;
  }

  public updateCallbacks(callbacks: RaceClientCallbacks): void {
    this.callbacks = callbacks;
  }

  public getTransport(): RaceTransport | null {
    return this.transport;
  }

  public isConnected(): boolean {
    if (this.transport === 'cloud') return getVerifiedUid() !== null;
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  private tryConnectWs(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws/race`;

      let settled = false;
      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('WebSocket unavailable.'));
        return;
      }
      this.ws = ws;

      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close();
          } catch {
            // ignore
          }
          if (this.ws === ws) this.ws = null;
          reject(new Error('WebSocket server timed out.'));
        }
      }, WS_CONNECT_TIMEOUT_MS);

      ws.addEventListener('open', () => {
        window.clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve();
        }
      });

      ws.addEventListener('message', (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as ServerToClientMessage;
          if (msg.type === 'welcome') {
            this.playerId = msg.playerId;
            this.callbacks.onWelcome?.(msg.playerId);
          } else if (msg.type === 'room_state') {
            this.callbacks.onRoomState?.(msg.room);
          } else if (msg.type === 'public_rooms') {
            this.callbacks.onPublicRooms?.(msg.rooms);
          } else if (msg.type === 'runner_update') {
            this.callbacks.onRunnerUpdate?.(msg.runner);
          } else if (msg.type === 'error') {
            this.callbacks.onError?.(msg.message);
          }
        } catch {
          // ignore malformed frames
        }
      });

      ws.addEventListener('close', () => {
        window.clearTimeout(timer);
        if (this.ws === ws) this.ws = null;
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket connection closed.'));
        } else if (!this.closedManually && this.transport === 'ws') {
          this.transport = null;
          this.callbacks.onConnectionChange?.(false);
          this.callbacks.onTransportChange?.(null);
          this.callbacks.onError?.('Disconnected from the race room.');
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          window.clearTimeout(timer);
          settled = true;
          if (this.ws === ws) this.ws = null;
          reject(new Error('WebSocket server unreachable.'));
        }
      });
    });
  }

  public async connect(): Promise<RaceTransport> {
    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      return 'ws';
    }
    if (this.transport === 'cloud' && getVerifiedUid()) {
      return 'cloud';
    }
    if (this.connectPromise) return this.connectPromise;

    this.closedManually = false;
    this.connectPromise = (async (): Promise<RaceTransport> => {
      // 1. Try low-latency WebSocket race server first when running with server.ts
      if (!this.wsUnavailable) {
        try {
          await this.tryConnectWs();
          this.transport = 'ws';
          this.callbacks.onTransportChange?.('ws');
          this.callbacks.onConnectionChange?.(true);
          return 'ws';
        } catch {
          // Static hosts (e.g., Vercel) do not run /ws/race — switch cleanly to real-time Firestore rooms
          this.wsUnavailable = true;
        }
      }

      // 2. Real-time Firestore Cloud Race Rooms fallback
      const uid = getVerifiedUid();
      if (!uid) {
        throw new RaceAuthRequiredError();
      }
      this.transport = 'cloud';
      this.playerId = uid;
      this.callbacks.onTransportChange?.('cloud');
      this.callbacks.onConnectionChange?.(true);
      this.callbacks.onWelcome?.(uid);
      return 'cloud';
    })().finally(() => {
      this.connectPromise = null;
    });

    return this.connectPromise;
  }

  private sendWs(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  // ---------- CLOUD (FIRESTORE) HELPERS ----------

  private buildCloudPlayerPayload(
    uid: string,
    overrides?: Partial<CloudPlayerDoc>,
  ): Record<string, unknown> {
    const merged = {
      id: uid,
      name: sanitizeName(this.cloudProfile.name),
      skin: this.cloudProfile.skin,
      ready: this.cloudLocalStats.ready,
      connected: true,
      alive: this.cloudLocalStats.alive,
      hearts: Math.floor(clampNum(this.cloudLocalStats.hearts, 0, 3, 3)),
      score: Math.floor(clampNum(this.cloudLocalStats.score, 0, 10_000_000, 0)),
      coins: Math.floor(clampNum(this.cloudLocalStats.coins, 0, 100_000, 0)),
      distance: clampNum(this.cloudLocalStats.distance, 0, 1_000_000, 0),
      placement: null as number | null,
      eliminatedAt: this.cloudLocalStats.eliminatedAt,
      x: clampNum(this.cloudLocalStats.x, -8, 8, 0),
      y: clampNum(this.cloudLocalStats.y, 0, 8, 0),
      sliding: Boolean(this.cloudLocalStats.sliding),
      powerUp: sanitizePowerUp(this.cloudLocalStats.powerUp),
      powerUpSeq: Math.floor(clampNum(this.cloudLocalStats.powerUpSeq, 0, 100_000, 0)),
      hitSeq: Math.floor(clampNum(this.cloudLocalStats.hitSeq, 0, 100_000, 0)),
      ...overrides,
    };

    return {
      ...merged,
      updatedAt: serverTimestamp(),
    };
  }

  private resetCloudLocalStats(ready = true): void {
    this.cloudLocalStats = {
      score: 0,
      coins: 0,
      distance: 0,
      hearts: 3,
      alive: true,
      x: 0,
      y: 0,
      sliding: false,
      powerUp: null,
      powerUpSeq: 0,
      hitSeq: 0,
      ready,
      eliminatedAt: null,
    };
    this.cloudLastAlive = true;
    this.cloudLastHearts = 3;
    this.cloudLastPowerUpSeq = 0;
    this.cloudLastStateSentAt = 0;
  }

  private computeSortedPlacements(players: CloudPlayerDoc[]): Map<string, number> {
    const sorted = [...players].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if (!a.alive && !b.alive) {
        const ae = a.eliminatedAt ?? 0;
        const be = b.eliminatedAt ?? 0;
        if (ae !== be) return be - ae;
      }
      if (b.distance !== a.distance) return b.distance - a.distance;
      return b.score - a.score;
    });
    const map = new Map<string, number>();
    sorted.forEach((p, idx) => map.set(p.id, Math.min(4, idx + 1)));
    return map;
  }

  private emitCloudRoomSnapshot(): void {
    const room = this.cloudRoomData;
    if (!room) return;
    const playerList = Array.from(this.cloudPlayers.values()).filter((p) => p.connected);
    const placements =
      room.status === 'finished' ? this.computeSortedPlacements(playerList) : new Map<string, number>();

    const snapshot: RaceRoomSnapshot = {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      seed: room.seed,
      countdownEndsAt: room.countdownEndsAt,
      startedAt: room.startedAt,
      winnerId: room.winnerId,
      maxPlayers: MAX_PLAYERS,
      isPublic: Boolean(room.isPublic),
      players: playerList.map((p) => ({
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
        placement: placements.get(p.id) ?? p.placement,
      })),
    };
    this.callbacks.onRoomState?.(snapshot);
  }

  private clearCloudTimers(): void {
    if (this.cloudCountdownTimer !== null) {
      window.clearTimeout(this.cloudCountdownTimer);
      this.cloudCountdownTimer = null;
    }
  }

  private unsubscribeCloud(): void {
    this.clearCloudTimers();
    this.unsubRoom?.();
    this.unsubRoom = null;
    this.unsubPlayers?.();
    this.unsubPlayers = null;
    this.cloudRoomCode = null;
    this.cloudRoomData = null;
    this.cloudPlayers.clear();
    this.cloudLastSeed = null;
  }

  private subscribeToCloudRoom(code: string): void {
    this.unsubscribeCloud();
    this.cloudRoomCode = code;
    const uid = getVerifiedUid();

    const roomRef = doc(db, RACE_ROOMS_COLLECTION, code);
    this.unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          this.callbacks.onError?.('That race room was closed.');
          this.unsubscribeCloud();
          return;
        }
        const data = snap.data() as CloudRoomDoc;
        const prevSeed = this.cloudLastSeed;
        const prevStatus = this.cloudRoomData?.status ?? null;
        this.cloudRoomData = {
          code: data.code,
          hostId: data.hostId,
          status: data.status,
          seed: data.seed,
          countdownEndsAt: data.countdownEndsAt ?? null,
          startedAt: data.startedAt ?? null,
          winnerId: data.winnerId ?? null,
          maxPlayers: data.maxPlayers ?? MAX_PLAYERS,
          isPublic: Boolean(data.isPublic),
          hostName: data.hostName,
        };
        this.cloudLastSeed = data.seed;

        // When host triggers a rematch (new seed, back to lobby), reset ONLY our own player doc
        if (
          uid &&
          data.status === 'lobby' &&
          prevSeed !== null &&
          data.seed !== prevSeed &&
          prevStatus === 'finished'
        ) {
          this.resetCloudLocalStats(true);
          const myRef = doc(db, RACE_ROOMS_COLLECTION, code, 'players', uid);
          void setDoc(myRef, this.buildCloudPlayerPayload(uid)).catch(() => {});
        }

        // Non-host safety: if countdown clock expired and status is still countdown, move to racing
        if (data.status === 'countdown' && data.countdownEndsAt && uid) {
          const delay = Math.max(0, data.countdownEndsAt - Date.now());
          this.clearCloudTimers();
          const bufferMs = data.hostId === uid ? 0 : 800;
          this.cloudCountdownTimer = window.setTimeout(() => {
            if (this.cloudRoomCode === code && this.cloudRoomData?.status === 'countdown') {
              void updateDoc(roomRef, {
                status: 'racing',
                startedAt: Date.now(),
                countdownEndsAt: null,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
          }, delay + bufferMs);
        } else {
          this.clearCloudTimers();
        }

        this.emitCloudRoomSnapshot();
      },
      (error) => {
        console.error('Race room listener error:', error);
        this.callbacks.onError?.('Lost sync with the race room. Please try again.');
      },
    );

    const playersQuery = query(
      collection(db, RACE_ROOMS_COLLECTION, code, 'players'),
      limit(MAX_PLAYERS),
    );
    this.unsubPlayers = onSnapshot(
      playersQuery,
      (snap) => {
        this.cloudPlayers.clear();
        snap.forEach((docSnap) => {
          const p = docSnap.data() as CloudPlayerDoc;
          this.cloudPlayers.set(p.id, p);
          if (uid && p.id !== uid && this.cloudRoomData?.status === 'racing') {
            this.callbacks.onRunnerUpdate?.({
              id: p.id,
              x: clampNum(p.x, -8, 8, 0),
              y: clampNum(p.y, 0, 8, 0),
              sliding: Boolean(p.sliding),
              distance: clampNum(p.distance, 0, 1_000_000, 0),
              score: Math.floor(clampNum(p.score, 0, 10_000_000, 0)),
              coins: Math.floor(clampNum(p.coins, 0, 100_000, 0)),
              hearts: Math.floor(clampNum(p.hearts, 0, 3, 0)),
              alive: Boolean(p.alive),
              powerUp: sanitizePowerUp(p.powerUp),
              powerUpSeq: Math.floor(clampNum(p.powerUpSeq, 0, 100_000, 0)),
              hitSeq: Math.floor(clampNum(p.hitSeq, 0, 100_000, 0)),
            });
          }
        });

        this.emitCloudRoomSnapshot();

        // Check if race should finalize (<= 1 alive racer left while racing)
        if (uid && this.cloudRoomData?.status === 'racing') {
          const connected = Array.from(this.cloudPlayers.values()).filter((p) => p.connected);
          const alive = connected.filter((p) => p.alive);
          if (connected.length >= 2 && alive.length <= 1) {
            const placements = this.computeSortedPlacements(connected);
            const winnerId =
              alive.length === 1
                ? alive[0].id
                : Array.from(placements.entries()).find(([, pl]) => pl === 1)?.[0] ?? null;
            void updateDoc(roomRef, {
              status: 'finished',
              winnerId,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      },
      (error) => {
        console.error('Race players listener error:', error);
      },
    );
  }

  private mapCloudError(error: unknown, fallback: string): string {
    const raw = error instanceof Error ? error.message : String(error);
    if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
      return 'Please sign in with Google to create or join live races.';
    }
    if (raw.includes('Quota exceeded')) {
      return 'Race service is temporarily busy. Please try again later.';
    }
    return fallback;
  }

  // ---------- PUBLIC UNIFIED API ----------

  public async listPublicRooms(): Promise<PublicRaceRoomSummary[]> {
    const mode = await this.connect();
    if (mode === 'ws') {
      this.sendWs({ type: 'list_public_rooms' });
      return [];
    }
    const uid = getVerifiedUid();
    if (!uid) throw new RaceAuthRequiredError();

    try {
      const q = query(
        collection(db, RACE_ROOMS_COLLECTION),
        where('isPublic', '==', true),
        where('status', '==', 'lobby'),
        limit(10),
      );
      const snap = await getDocs(q);
      const out: PublicRaceRoomSummary[] = [];
      for (const roomDoc of snap.docs) {
        const d = roomDoc.data() as CloudRoomDoc;
        const pSnap = await getDocs(
          query(collection(db, RACE_ROOMS_COLLECTION, d.code, 'players'), limit(MAX_PLAYERS)),
        );
        if (pSnap.size > 0 && pSnap.size < MAX_PLAYERS) {
          out.push({
            code: d.code,
            hostName: sanitizeName(d.hostName || 'Runner'),
            playerCount: pSnap.size,
            maxPlayers: MAX_PLAYERS,
            status: d.status,
          });
        }
      }
      this.callbacks.onPublicRooms?.(out);
      return out;
    } catch {
      return [];
    }
  }

  public async quickMatch(name: string, skin: SkinId): Promise<void> {
    const mode = await this.connect();
    if (mode === 'ws') {
      this.sendWs({ type: 'quick_match', name, skin });
      return;
    }
    const open = await this.listPublicRooms();
    if (open.length > 0) {
      await this.joinRoom(open[0].code, name, skin);
      return;
    }
    await this.createRoom(name, skin, true);
  }

  public async createRoom(name: string, skin: SkinId, isPublic = false): Promise<void> {
    const mode = await this.connect();
    if (mode === 'ws') {
      this.sendWs({ type: 'create_room', name, skin, isPublic });
      return;
    }

    const uid = getVerifiedUid();
    if (!uid) throw new RaceAuthRequiredError();

    this.cloudProfile = { name: sanitizeName(name), skin };
    this.resetCloudLocalStats(true);

    try {
      let chosenCode: string | null = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = generateRoomCode();
        const existing = await getDoc(doc(db, RACE_ROOMS_COLLECTION, candidate));
        if (!existing.exists()) {
          chosenCode = candidate;
          break;
        }
      }
      if (!chosenCode) {
        throw new Error('Could not generate a unique room code. Please try again.');
      }

      const roomRef = doc(db, RACE_ROOMS_COLLECTION, chosenCode);
      const seed = generateSeed();
      await setDoc(roomRef, {
        code: chosenCode,
        hostId: uid,
        status: 'lobby',
        seed,
        countdownEndsAt: null,
        startedAt: null,
        winnerId: null,
        maxPlayers: MAX_PLAYERS,
        isPublic: Boolean(isPublic),
        hostName: sanitizeName(name),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const playerRef = doc(db, RACE_ROOMS_COLLECTION, chosenCode, 'players', uid);
      await setDoc(playerRef, this.buildCloudPlayerPayload(uid));

      this.subscribeToCloudRoom(chosenCode);
    } catch (error) {
      throw new Error(this.mapCloudError(error, 'Could not create race room. Please try again.'));
    }
  }

  public async joinRoom(codeRaw: string, name: string, skin: SkinId): Promise<void> {
    const mode = await this.connect();
    const code = codeRaw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (code.length < 4) {
      throw new Error('Enter a valid 5-character room code.');
    }

    if (mode === 'ws') {
      this.sendWs({ type: 'join_room', code, name, skin });
      return;
    }

    const uid = getVerifiedUid();
    if (!uid) throw new RaceAuthRequiredError();

    this.cloudProfile = { name: sanitizeName(name), skin };
    this.resetCloudLocalStats(true);

    try {
      const roomRef = doc(db, RACE_ROOMS_COLLECTION, code);
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) {
        throw new Error(`Room ${code} was not found.`);
      }
      const room = roomSnap.data() as CloudRoomDoc;
      if (room.status !== 'lobby') {
        throw new Error('That race is already underway.');
      }

      const playersSnap = await getDocs(
        query(collection(db, RACE_ROOMS_COLLECTION, code, 'players'), limit(MAX_PLAYERS)),
      );
      const alreadyIn = playersSnap.docs.some((d) => d.id === uid);
      if (!alreadyIn && playersSnap.size >= MAX_PLAYERS) {
        throw new Error(`Room ${code} is full (max ${MAX_PLAYERS} players).`);
      }

      const playerRef = doc(db, RACE_ROOMS_COLLECTION, code, 'players', uid);
      await setDoc(playerRef, this.buildCloudPlayerPayload(uid));

      this.subscribeToCloudRoom(code);
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('not found') ||
          error.message.includes('underway') ||
          error.message.includes('is full'))
      ) {
        throw error;
      }
      throw new Error(this.mapCloudError(error, 'Could not join race room. Please try again.'));
    }
  }

  public updateProfile(name: string, skin: SkinId): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'update_profile', name, skin });
      return;
    }
    this.cloudProfile = { name: sanitizeName(name), skin };
    const uid = getVerifiedUid();
    if (uid && this.cloudRoomCode) {
      const ref = doc(db, RACE_ROOMS_COLLECTION, this.cloudRoomCode, 'players', uid);
      void setDoc(ref, this.buildCloudPlayerPayload(uid)).catch(() => {});
    }
  }

  public setReady(ready: boolean): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'set_ready', ready });
      return;
    }
    this.cloudLocalStats.ready = ready;
    const uid = getVerifiedUid();
    if (uid && this.cloudRoomCode) {
      const ref = doc(db, RACE_ROOMS_COLLECTION, this.cloudRoomCode, 'players', uid);
      void setDoc(ref, this.buildCloudPlayerPayload(uid, { ready })).catch(() => {});
    }
  }

  public startRace(): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'start_race' });
      return;
    }
    const uid = getVerifiedUid();
    const room = this.cloudRoomData;
    if (!uid || !room || room.hostId !== uid || room.status !== 'lobby') return;

    const connected = Array.from(this.cloudPlayers.values()).filter((p) => p.connected);
    if (connected.length < 2) {
      this.callbacks.onError?.('Invite at least 1 friend before starting the race.');
      return;
    }
    if (!connected.every((p) => p.ready || p.id === room.hostId)) {
      this.callbacks.onError?.('Everyone must be ready before starting.');
      return;
    }

    const roomRef = doc(db, RACE_ROOMS_COLLECTION, room.code);
    void updateDoc(roomRef, {
      status: 'countdown',
      countdownEndsAt: Date.now() + COUNTDOWN_MS,
      startedAt: null,
      winnerId: null,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      this.callbacks.onError?.(this.mapCloudError(err, 'Could not start the race.'));
    });
  }

  public sendRunnerState(state: RunnerTelemetryPayload): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'runner_state', state });
      return;
    }
    const uid = getVerifiedUid();
    if (!uid || !this.cloudRoomCode || this.cloudRoomData?.status !== 'racing') return;

    this.cloudLocalStats = {
      ...this.cloudLocalStats,
      ...state,
    };

    const now = Date.now();
    const criticalChange =
      state.alive !== this.cloudLastAlive ||
      state.hearts !== this.cloudLastHearts ||
      state.powerUpSeq !== this.cloudLastPowerUpSeq;

    if (!criticalChange && now - this.cloudLastStateSentAt < CLOUD_TELEMETRY_INTERVAL_MS) {
      return;
    }

    this.cloudLastStateSentAt = now;
    this.cloudLastAlive = state.alive;
    this.cloudLastHearts = state.hearts;
    this.cloudLastPowerUpSeq = state.powerUpSeq;

    const ref = doc(db, RACE_ROOMS_COLLECTION, this.cloudRoomCode, 'players', uid);
    void setDoc(ref, this.buildCloudPlayerPayload(uid)).catch(() => {});
  }

  public sendEliminated(score: number, coins: number, distance: number): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'player_eliminated', score, coins, distance });
      return;
    }
    const uid = getVerifiedUid();
    if (!uid || !this.cloudRoomCode) return;

    this.cloudLocalStats.alive = false;
    this.cloudLocalStats.hearts = 0;
    this.cloudLocalStats.score = Math.floor(clampNum(score, 0, 10_000_000, 0));
    this.cloudLocalStats.coins = Math.floor(clampNum(coins, 0, 100_000, 0));
    this.cloudLocalStats.distance = clampNum(distance, 0, 1_000_000, 0);
    this.cloudLocalStats.eliminatedAt = Date.now();
    this.cloudLastAlive = false;
    this.cloudLastHearts = 0;

    const ref = doc(db, RACE_ROOMS_COLLECTION, this.cloudRoomCode, 'players', uid);
    void setDoc(ref, this.buildCloudPlayerPayload(uid)).catch(() => {});
  }

  public requestRematch(): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'rematch' });
      return;
    }
    const uid = getVerifiedUid();
    const room = this.cloudRoomData;
    if (!uid || !room || room.status !== 'finished') return;
    if (room.hostId !== uid) {
      this.callbacks.onError?.('Waiting for the room host to start the rematch.');
      return;
    }
    this.resetCloudLocalStats(true);
    const roomRef = doc(db, RACE_ROOMS_COLLECTION, room.code);
    void updateDoc(roomRef, {
      status: 'lobby',
      seed: generateSeed(),
      countdownEndsAt: null,
      startedAt: null,
      winnerId: null,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      this.callbacks.onError?.(this.mapCloudError(err, 'Could not restart the room.'));
    });
  }

  public leaveRoom(): void {
    if (this.transport === 'ws') {
      this.sendWs({ type: 'leave_room' });
      return;
    }

    const code = this.cloudRoomCode;
    const room = this.cloudRoomData;
    const uid = getVerifiedUid();

    if (code && uid) {
      const others = Array.from(this.cloudPlayers.values()).filter(
        (p) => p.connected && p.id !== uid,
      );
      if (room && room.hostId === uid && others.length > 0) {
        const roomRef = doc(db, RACE_ROOMS_COLLECTION, code);
        void updateDoc(roomRef, {
          hostId: others[0].id,
          status: room.status === 'countdown' ? 'lobby' : room.status,
          countdownEndsAt: room.status === 'countdown' ? null : room.countdownEndsAt,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      const myRef = doc(db, RACE_ROOMS_COLLECTION, code, 'players', uid);
      void deleteDoc(myRef).catch(() => {});
    }
    this.unsubscribeCloud();
  }

  public disconnect(): void {
    this.closedManually = true;
    this.connectPromise = null;
    this.unsubscribeCloud();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.transport = null;
    this.callbacks.onTransportChange?.(null);
    this.callbacks.onConnectionChange?.(false);
  }
}
