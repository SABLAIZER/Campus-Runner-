import type {
  ClientToServerMessage,
  RaceRoomSnapshot,
  RemoteRunnerUpdate,
  RunnerTelemetryPayload,
  ServerToClientMessage,
} from './raceTypes';
import type { SkinId } from './skins';

export interface RaceClientCallbacks {
  onWelcome?: (playerId: string) => void;
  onRoomState?: (room: RaceRoomSnapshot) => void;
  onRunnerUpdate?: (runner: RemoteRunnerUpdate) => void;
  onError?: (message: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export class RaceClient {
  private ws: WebSocket | null = null;
  private callbacks: RaceClientCallbacks;
  private connectPromise: Promise<void> | null = null;
  private closedManually = false;

  public playerId: string | null = null;

  constructor(callbacks: RaceClientCallbacks) {
    this.callbacks = callbacks;
  }

  public updateCallbacks(callbacks: RaceClientCallbacks): void {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public connect(): Promise<void> {
    if (this.isConnected()) return Promise.resolve();
    if (this.connectPromise) return this.connectPromise;

    this.closedManually = false;
    this.connectPromise = new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws/race`;

      let settled = false;
      const ws = new WebSocket(url);
      this.ws = ws;

      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          ws.close();
          reject(new Error('Could not connect to race server. Please try again.'));
        }
      }, 6500);

      ws.addEventListener('open', () => {
        window.clearTimeout(timer);
        this.callbacks.onConnectionChange?.(true);
        if (!settled) {
          settled = true;
          this.connectPromise = null;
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
        this.callbacks.onConnectionChange?.(false);
        this.ws = null;
        this.connectPromise = null;
        if (!settled) {
          settled = true;
          reject(new Error('Race connection closed.'));
        } else if (!this.closedManually) {
          this.callbacks.onError?.('Disconnected from the race room.');
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          window.clearTimeout(timer);
          settled = true;
          this.connectPromise = null;
          reject(new Error('Could not reach the multiplayer race server.'));
        }
      });
    });

    return this.connectPromise;
  }

  private send(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public async createRoom(name: string, skin: SkinId): Promise<void> {
    await this.connect();
    this.send({ type: 'create_room', name, skin });
  }

  public async joinRoom(code: string, name: string, skin: SkinId): Promise<void> {
    await this.connect();
    this.send({ type: 'join_room', code: code.trim().toUpperCase(), name, skin });
  }

  public updateProfile(name: string, skin: SkinId): void {
    this.send({ type: 'update_profile', name, skin });
  }

  public setReady(ready: boolean): void {
    this.send({ type: 'set_ready', ready });
  }

  public startRace(): void {
    this.send({ type: 'start_race' });
  }

  public sendRunnerState(state: RunnerTelemetryPayload): void {
    this.send({ type: 'runner_state', state });
  }

  public sendEliminated(score: number, coins: number, distance: number): void {
    this.send({ type: 'player_eliminated', score, coins, distance });
  }

  public requestRematch(): void {
    this.send({ type: 'rematch' });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
  }

  public disconnect(): void {
    this.closedManually = true;
    this.connectPromise = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.callbacks.onConnectionChange?.(false);
  }
}
