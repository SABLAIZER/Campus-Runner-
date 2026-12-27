import type { RacePowerUpKind, RaceRoomSnapshot } from './raceTypes';
import type { SkinId } from './skins';

const AI_ROSTER: { name: string; skin: SkinId; pace: number; skill: number }[] = [
  { name: 'Ama AI', skin: 'ama', pace: 1.0, skill: 0.72 },
  { name: 'Kwame AI', skin: 'kwame', pace: 0.97, skill: 0.65 },
  { name: 'Efua AI', skin: 'efua', pace: 1.02, skill: 0.78 },
  { name: 'Kofi AI', skin: 'kofi', pace: 0.95, skill: 0.6 },
  { name: 'Yaw AI', skin: 'kente_grad', pace: 1.01, skill: 0.74 },
  { name: 'Akosua AI', skin: 'lab_coat', pace: 0.99, skill: 0.68 },
  { name: 'Kojo AI', skin: 'engineering', pace: 0.96, skill: 0.64 },
  { name: 'Abena AI', skin: 'sports_kit', pace: 1.01, skill: 0.76 },
];

const POWER_UPS: Exclude<RacePowerUpKind, null>[] = [
  'speed',
  'magnet',
  'freeze',
  'shield',
  'hoverboard',
];

const LANE_X = [-2.55, 0, 2.55];

export type AiDifficulty = 'chill' | 'pro' | 'chaos';
export type RaceModeKind = 'endless' | 'sprint_1200' | 'sprint_2200';

export const RIVAL_OVERTAKE_LINES = [
  'See you at the hall!',
  'Too slow, fresher!',
  'Catch this dust!',
  'GPA & speed, baby!',
  'My Trotro leaves now!',
];

export const PLAYER_OVERTAKE_LINES = [
  'Nooo, wait up!',
  'Hey, slow down!',
  'Okay I see you!',
  'Not letting you win!',
  'Rematch loading!',
];

export const RIVAL_POWERUP_LINES = [
  'Boost mode ON!',
  'Power-up locked!',
  'Watch me fly!',
];

export function getTargetDistanceForMode(mode: RaceModeKind): number | null {
  if (mode === 'sprint_1200') return 1200;
  if (mode === 'sprint_2200') return 2200;
  return null;
}

export interface AiRivalState {
  id: string;
  name: string;
  skin: SkinId;
  alive: boolean;
  hearts: number;
  score: number;
  coins: number;
  distance: number;
  lane: number;
  x: number;
  y: number;
  jumpTimer: number;
  slideTimer: number;
  laneCooldown: number;
  actionCooldown: number;
  hitCooldown: number;
  powerUp: RacePowerUpKind;
  powerUpTimer: number;
  powerUpSeq: number;
  hitSeq: number;
  eliminatedAt: number | null;
  placement: number | null;
  pace: number;
  skill: number;
}

export function createAiRivals(
  count: number,
  excludeSkin?: SkinId,
  difficulty: AiDifficulty = 'pro',
): AiRivalState[] {
  const clamped = Math.max(1, Math.min(3, Math.round(count)));
  const shuffled = [...AI_ROSTER]
    .filter((entry) => entry.skin !== excludeSkin)
    .sort(() => Math.random() - 0.5);
  const pool = shuffled.length >= clamped ? shuffled : [...AI_ROSTER];

  const paceMult = difficulty === 'chill' ? 0.9 : difficulty === 'chaos' ? 1.04 : 0.97;
  const skillBoost = difficulty === 'chill' ? -0.18 : difficulty === 'chaos' ? 0.22 : 0;

  return pool.slice(0, clamped).map((entry, idx) => {
    const startLane = idx % 3;
    return {
      id: `ai_${idx + 1}`,
      name: entry.name,
      skin: entry.skin,
      alive: true,
      hearts: 3,
      score: 0,
      coins: 0,
      distance: 0,
      lane: startLane,
      x: LANE_X[startLane],
      y: 0,
      jumpTimer: 0,
      slideTimer: 0,
      laneCooldown: 0.8 + Math.random() * 1.4,
      actionCooldown: 2.0 + Math.random() * 2.5,
      hitCooldown: difficulty === 'chill' ? 8 + Math.random() * 7 : difficulty === 'chaos' ? 15 + Math.random() * 12 : 12 + Math.random() * 10,
      powerUp: null,
      powerUpTimer: 0,
      powerUpSeq: 0,
      hitSeq: 0,
      eliminatedAt: null,
      placement: null,
      pace: entry.pace * paceMult * (0.96 + Math.random() * 0.08),
      skill: Math.max(0.35, Math.min(1.0, entry.skill + skillBoost)),
    };
  });
}

function getExpectedTrackSpeed(elapsedSec: number): number {
  if (elapsedSec <= 2.0) return 16.0;
  if (elapsedSec < 7.0) {
    const t = (elapsedSec - 2.0) / 5.0;
    const eased = t * t * (3 - 2 * t);
    return 16.0 + (20.5 - 16.0) * eased;
  }
  const lvl = 1 + Math.floor(elapsedSec / 22);
  return Math.min(45, 20.5 + (lvl - 1) * 3.8);
}

export function stepAiRivals(
  rivals: AiRivalState[],
  dt: number,
  playerDistance: number,
  elapsedSec: number,
  difficulty: AiDifficulty = 'pro',
  sprintTargetDistance: number | null = null,
  playerTrackSpeed?: number,
): void {
  const baseSpeed =
    playerTrackSpeed !== undefined && playerTrackSpeed > 0
      ? playerTrackSpeed
      : getExpectedTrackSpeed(elapsedSec);

  for (const bot of rivals) {
    if (!bot.alive) continue;

    // Gentle rubber-banding keeps the pack tight and fair against the player's actual speed
    const gap = bot.distance - playerDistance;
    const rubberMin = difficulty === 'chill' ? 0.8 : difficulty === 'chaos' ? 0.92 : 0.86;
    const rubberMax = difficulty === 'chill' ? 1.02 : difficulty === 'chaos' ? 1.14 : 1.08;
    const rubberBand = Math.max(rubberMin, Math.min(rubberMax, 1 - gap * 0.008));
    const powerBoost = bot.powerUp === 'speed' ? 1.12 : bot.powerUp === 'hoverboard' ? 1.05 : 1;
    const speed = baseSpeed * bot.pace * rubberBand * powerBoost;

    bot.distance += speed * dt;
    bot.score += Math.round(speed * dt * (bot.powerUp === 'speed' ? 1.65 : 1.05));
    if (Math.random() < dt * (bot.powerUp === 'magnet' ? 2.8 : 1.35)) {
      bot.coins += 1;
      bot.score += 10;
    }

    // Lane weaving
    bot.laneCooldown -= dt;
    if (bot.laneCooldown <= 0) {
      bot.laneCooldown = (difficulty === 'chaos' ? 0.7 : 1.0) + Math.random() * 1.9;
      const options = [0, 1, 2].filter((l) => l !== bot.lane);
      bot.lane = options[Math.floor(Math.random() * options.length)];
    }
    const targetX = LANE_X[bot.lane];
    bot.x += (targetX - bot.x) * Math.min(1, dt * 8);

    // Occasional jumps & slides to feel alive on screen
    if (bot.jumpTimer > 0) {
      bot.jumpTimer = Math.max(0, bot.jumpTimer - dt);
      const t = 1 - bot.jumpTimer / 0.58;
      bot.y = Math.max(0, Math.sin(t * Math.PI) * 1.65);
    } else {
      bot.y = 0;
    }

    if (bot.slideTimer > 0) {
      bot.slideTimer = Math.max(0, bot.slideTimer - dt);
    }

    bot.actionCooldown -= dt;
    if (bot.actionCooldown <= 0 && bot.jumpTimer <= 0 && bot.slideTimer <= 0) {
      bot.actionCooldown = (difficulty === 'chaos' ? 1.3 : 1.8) + Math.random() * 2.5;
      const roll = Math.random();
      if (roll < 0.45) {
        bot.jumpTimer = 0.58;
      } else if (roll < 0.7) {
        bot.slideTimer = 0.65;
      } else if (!bot.powerUp) {
        bot.powerUp = POWER_UPS[Math.floor(Math.random() * POWER_UPS.length)];
        bot.powerUpTimer = 6.5;
        bot.powerUpSeq += 1;
      }
    }

    // Power-up decay
    if (bot.powerUpTimer > 0) {
      bot.powerUpTimer -= dt;
      if (bot.powerUpTimer <= 0) {
        bot.powerUp = null;
        bot.powerUpTimer = 0;
      }
    }

    // Fair obstacle hits & eventual elimination (slower drain in Finish-Line Sprint so you race to the arch!)
    bot.hitCooldown -= dt;
    const hitFloor = sprintTargetDistance !== null ? 1.4 : 1.0;
    if (bot.hitCooldown <= 0 && elapsedSec > 10) {
      const difficultyScale = Math.max(0.55, 1.15 - elapsedSec * 0.008) * hitFloor;
      bot.hitCooldown = (8.5 + Math.random() * 11) * difficultyScale * (0.75 + bot.skill * 0.55);

      if (bot.powerUp === 'shield' || bot.powerUp === 'hoverboard') {
        bot.powerUp = null;
        bot.powerUpTimer = 0;
        bot.hitSeq += 1;
      } else {
        bot.hearts = Math.max(0, bot.hearts - 1);
        bot.hitSeq += 1;
        if (bot.hearts <= 0) {
          bot.alive = false;
          bot.eliminatedAt = Date.now();
          bot.powerUp = null;
          bot.powerUpTimer = 0;
        }
      }
    }
  }
}

export function buildAiRaceRoomSnapshot(
  code: string,
  seed: number,
  status: RaceRoomSnapshot['status'],
  myId: string,
  myName: string,
  mySkin: SkinId,
  myStats: {
    alive: boolean;
    hearts: number;
    score: number;
    coins: number;
    distance: number;
    eliminatedAt: number | null;
  },
  rivals: AiRivalState[],
  countdownEndsAt: number | null,
  startedAt: number | null,
): RaceRoomSnapshot {
  const players: RaceRoomSnapshot['players'] = [
    {
      id: myId,
      name: myName,
      skin: mySkin,
      ready: true,
      connected: true,
      alive: myStats.alive,
      hearts: myStats.hearts,
      score: myStats.score,
      coins: myStats.coins,
      distance: myStats.distance,
      placement: null,
      eliminatedAt: myStats.eliminatedAt,
    },
    ...rivals.map((r) => ({
      id: r.id,
      name: r.name,
      skin: r.skin,
      ready: true,
      connected: true,
      alive: r.alive,
      hearts: r.hearts,
      score: r.score,
      coins: r.coins,
      distance: r.distance,
      placement: r.placement,
      eliminatedAt: r.eliminatedAt,
    })),
  ];

  // Rank players: alive first (furthest distance leads), then eliminated (latest eliminated / furthest distance)
  const sorted = [...players].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (b.distance !== a.distance) return b.distance - a.distance;
    return b.score - a.score;
  });

  if (status === 'finished') {
    sorted.forEach((p, idx) => {
      p.placement = idx + 1;
    });
  }

  return {
    code,
    hostId: myId,
    status,
    seed,
    countdownEndsAt,
    startedAt,
    winnerId: status === 'finished' ? (sorted[0]?.id ?? myId) : null,
    maxPlayers: 4,
    isPublic: false,
    players: sorted,
  };
}
