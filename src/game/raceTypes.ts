import { SkinId } from './skins';

export type RaceStatus = 'lobby' | 'countdown' | 'racing' | 'finished';
export type RacePowerUpKind = 'speed' | 'magnet' | 'freeze' | 'shield' | 'hoverboard' | null;

export interface RacePlayerSummary {
  id: string;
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
}

export interface RaceRoomSnapshot {
  code: string;
  hostId: string;
  status: RaceStatus;
  seed: number;
  countdownEndsAt: number | null;
  startedAt: number | null;
  winnerId: string | null;
  maxPlayers: number;
  isPublic?: boolean;
  players: RacePlayerSummary[];
}

export interface PublicRaceRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: RaceStatus;
}

export interface RunnerTelemetryPayload {
  x: number;
  y: number;
  sliding: boolean;
  distance: number;
  score: number;
  coins: number;
  hearts: number;
  alive: boolean;
  powerUp: RacePowerUpKind;
  powerUpSeq: number;
  hitSeq: number;
}

export interface RemoteRunnerUpdate extends RunnerTelemetryPayload {
  id: string;
}

export type ServerToClientMessage =
  | { type: 'welcome'; playerId: string }
  | { type: 'room_state'; room: RaceRoomSnapshot }
  | { type: 'public_rooms'; rooms: PublicRaceRoomSummary[] }
  | { type: 'runner_update'; runner: RemoteRunnerUpdate }
  | { type: 'room_closed'; reason: string }
  | { type: 'error'; message: string };

export type ClientToServerMessage =
  | { type: 'create_room'; name: string; skin: SkinId; isPublic?: boolean }
  | { type: 'join_room'; code: string; name: string; skin: SkinId }
  | { type: 'quick_match'; name: string; skin: SkinId }
  | { type: 'list_public_rooms' }
  | { type: 'update_profile'; name: string; skin: SkinId }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'start_race' }
  | { type: 'runner_state'; state: RunnerTelemetryPayload }
  | { type: 'player_eliminated'; score: number; coins: number; distance: number }
  | { type: 'rematch' }
  | { type: 'leave_room' };

export const VALID_RACE_SKIN_IDS: readonly SkinId[] = [
  'default',
  'lab_coat',
  'sports_kit',
  'engineering',
  'kente_grad',
  'ama',
  'kwame',
  'efua',
  'kofi',
];

/**
 * Deterministic seeded PRNG (Mulberry32) so every racer in a room
 * faces the exact same sequence of obstacles, coins, and power-ups.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
