export type UpgradeKind = 'speed' | 'magnet' | 'freeze' | 'shield' | 'hoverboard';

export interface PowerUpUpgradeState {
  speed: number; // 1..5
  magnet: number; // 1..5
  freeze: number; // 1..5
  shield: number; // 1..5
  hoverboard: number; // 1..5
}

export const MAX_UPGRADE_LEVEL = 5;
export const UPGRADE_COSTS = [0, 50, 100, 175, 275] as const;

export const SPEED_DURATIONS = [7.0, 9.0, 11.0, 13.0, 15.0] as const;
export const MAGNET_DURATIONS = [10.0, 12.5, 15.0, 17.5, 20.0] as const;
export const FREEZE_DURATIONS = [7.0, 9.0, 11.0, 13.0, 15.0] as const;
export const SHIELD_DURATIONS = [10.0, 12.5, 15.0, 18.0, 22.0] as const;
export const HOVERBOARD_DURATIONS = [11.0, 13.5, 16.0, 19.0, 23.0] as const;

export type MissionDifficulty = 'easy' | 'exciting' | 'hard';
export type MissionMetric =
  | 'coins'
  | 'score'
  | 'powerups'
  | 'seconds'
  | 'runs'
  | 'combo'
  | 'trotros'
  | 'gifts';

export interface DailyMission {
  id: string;
  title: string;
  difficulty: MissionDifficulty;
  metric: MissionMetric;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface DailyChallenge {
  id: string;
  title: string;
  tagline: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMission[]; // Always 3: 1 easy, 1 exciting, 1 hard
  dailyChallenge: DailyChallenge;
  allClearClaimed: boolean;
  challengeStreak: number;
  lastStreakDate: string | null;
}

export interface RunMissionStats {
  runCoins: number;
  score: number;
  powerUpsUsed: number;
  elapsedSeconds: number;
  maxCombo: number;
  trotrosDodged?: number;
  giftsOpened?: number;
}

export const ALL_CLEAR_BONUS_COINS = 120;

const UPGRADES_KEY = 'campus_runner_upgrades_v1';
const MISSIONS_KEY = 'campus_runner_daily_missions_v2';

const EASY_POOL: Omit<DailyMission, 'progress' | 'claimed' | 'difficulty'>[] = [
  { id: 'e_coins_30', title: 'Collect 30 gold coins', metric: 'coins', target: 30, reward: 55 },
  { id: 'e_trotros_8', title: 'Dodge 8 Trotros', metric: 'trotros', target: 8, reward: 60 },
  { id: 'e_seconds_40', title: 'Survive 40s in one run', metric: 'seconds', target: 40, reward: 55 },
  { id: 'e_runs_2', title: 'Finish 2 campus runs', metric: 'runs', target: 2, reward: 50 },
  { id: 'e_powerups_1', title: 'Activate 1 power-up', metric: 'powerups', target: 1, reward: 55 },
];

const EXCITING_POOL: Omit<DailyMission, 'progress' | 'claimed' | 'difficulty'>[] = [
  { id: 'm_combo_4', title: 'Hit a x4 coin combo', metric: 'combo', target: 4, reward: 120 },
  { id: 'm_trotros_22', title: 'Dodge 22 Trotros today', metric: 'trotros', target: 22, reward: 130 },
  { id: 'm_powerups_3', title: 'Activate 3 power-ups', metric: 'powerups', target: 3, reward: 115 },
  { id: 'm_gift_1', title: 'Open a Mystery Gift Box', metric: 'gifts', target: 1, reward: 135 },
  { id: 'm_score_2200', title: 'Score 2,200 pts in one run', metric: 'score', target: 2200, reward: 125 },
  { id: 'm_coins_95', title: 'Collect 95 gold coins', metric: 'coins', target: 95, reward: 120 },
];

const HARD_POOL: Omit<DailyMission, 'progress' | 'claimed' | 'difficulty'>[] = [
  { id: 'h_score_5000', title: 'Score 5,000 pts in one run', metric: 'score', target: 5000, reward: 260 },
  { id: 'h_seconds_120', title: 'Survive 2 full minutes in one run', metric: 'seconds', target: 120, reward: 250 },
  { id: 'h_trotros_45', title: 'Dodge 45 Trotros today', metric: 'trotros', target: 45, reward: 240 },
  { id: 'h_combo_6', title: 'Hit a blistering x6 coin combo', metric: 'combo', target: 6, reward: 275 },
  { id: 'h_coins_180', title: 'Collect 180 gold coins today', metric: 'coins', target: 180, reward: 230 },
];

const DAILY_CHALLENGE_POOL: Omit<DailyChallenge, 'progress' | 'claimed'>[] = [
  {
    id: 'dc_trotro_gauntlet',
    title: 'Trotro Gauntlet',
    tagline: 'Dodge 60 Trotros today without giving up!',
    metric: 'trotros',
    target: 60,
    reward: 350,
  },
  {
    id: 'dc_high_roller',
    title: 'High Roller Dash',
    tagline: 'Hit an epic 6,500 pts in a single run',
    metric: 'score',
    target: 6500,
    reward: 400,
  },
  {
    id: 'dc_treasure_hunt',
    title: 'Campus Treasure Hunt',
    tagline: 'Find and unwrap 2 Mystery Gift Boxes today',
    metric: 'gifts',
    target: 2,
    reward: 360,
  },
  {
    id: 'dc_marathon_run',
    title: 'Endurance Challenge',
    tagline: 'Outrun the lecturer for 150s in one run',
    metric: 'seconds',
    target: 150,
    reward: 380,
  },
  {
    id: 'dc_power_surge',
    title: 'Power Surge Day',
    tagline: 'Trigger 6 power-ups across today’s runs',
    metric: 'powerups',
    target: 6,
    reward: 340,
  },
  {
    id: 'dc_gold_rush',
    title: 'Golden Avenue Rush',
    tagline: 'Collect 250 gold coins before midnight UTC',
    metric: 'coins',
    target: 250,
    reward: 375,
  },
];

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const now = new Date(Date.now() - 86_400_000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickDailySet(dateKey: string): {
  missions: DailyMission[];
  dailyChallenge: DailyChallenge;
} {
  const seed = hashSeed(dateKey);
  const easy = EASY_POOL[seed % EASY_POOL.length];

  // Try to pick distinct metrics for Exciting & Hard so every goal feels fresh
  const usedMetrics = new Set<MissionMetric>([easy.metric]);

  let exciting = EXCITING_POOL[(seed + 3) % EXCITING_POOL.length];
  for (let i = 0; i < EXCITING_POOL.length; i++) {
    const cand = EXCITING_POOL[(seed + 3 + i) % EXCITING_POOL.length];
    if (!usedMetrics.has(cand.metric)) {
      exciting = cand;
      break;
    }
  }
  usedMetrics.add(exciting.metric);

  let hard = HARD_POOL[(seed + 7) % HARD_POOL.length];
  for (let i = 0; i < HARD_POOL.length; i++) {
    const cand = HARD_POOL[(seed + 7 + i) % HARD_POOL.length];
    if (!usedMetrics.has(cand.metric)) {
      hard = cand;
      break;
    }
  }

  const dc = DAILY_CHALLENGE_POOL[(seed + 11) % DAILY_CHALLENGE_POOL.length];

  return {
    missions: [
      { ...easy, difficulty: 'easy', progress: 0, claimed: false },
      { ...exciting, difficulty: 'exciting', progress: 0, claimed: false },
      { ...hard, difficulty: 'hard', progress: 0, claimed: false },
    ],
    dailyChallenge: { ...dc, progress: 0, claimed: false },
  };
}

export function loadPowerUpUpgrades(): PowerUpUpgradeState {
  const fallback: PowerUpUpgradeState = { speed: 1, magnet: 1, freeze: 1, shield: 1, hoverboard: 1 };
  try {
    const raw = localStorage.getItem(UPGRADES_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PowerUpUpgradeState>;
    const clamp = (v: unknown) => {
      const n = Math.floor(Number(v) || 1);
      return Math.max(1, Math.min(MAX_UPGRADE_LEVEL, n));
    };
    return {
      speed: clamp(parsed.speed),
      magnet: clamp(parsed.magnet),
      freeze: clamp(parsed.freeze),
      shield: clamp(parsed.shield),
      hoverboard: clamp(parsed.hoverboard),
    };
  } catch {
    return fallback;
  }
}

export function savePowerUpUpgrades(state: PowerUpUpgradeState): void {
  try {
    localStorage.setItem(UPGRADES_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getUpgradeCost(currentLevel: number): number | null {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_COSTS[currentLevel] ?? null;
}

export function getPowerUpDuration(kind: UpgradeKind, level?: number): number {
  const lv = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, level ?? loadPowerUpUpgrades()[kind]));
  if (kind === 'speed') return SPEED_DURATIONS[lv - 1];
  if (kind === 'magnet') return MAGNET_DURATIONS[lv - 1];
  if (kind === 'shield') return SHIELD_DURATIONS[lv - 1];
  if (kind === 'hoverboard') return HOVERBOARD_DURATIONS[lv - 1];
  return FREEZE_DURATIONS[lv - 1];
}

export function loadDailyMissions(): DailyMissionsState {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  let carriedStreak = 0;
  let carriedStreakDate: string | null = null;

  try {
    const raw = localStorage.getItem(MISSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyMissionsState>;
      carriedStreak = Math.max(0, Math.floor(Number(parsed.challengeStreak) || 0));
      carriedStreakDate = typeof parsed.lastStreakDate === 'string' ? parsed.lastStreakDate : null;

      if (
        parsed.dateKey === today &&
        Array.isArray(parsed.missions) &&
        parsed.missions.length === 3 &&
        parsed.dailyChallenge
      ) {
        return {
          dateKey: today,
          missions: parsed.missions.map((m) => ({
            ...m,
            progress: Math.max(0, Math.min(m.target, Math.floor(Number(m.progress) || 0))),
            claimed: Boolean(m.claimed),
          })),
          dailyChallenge: {
            ...parsed.dailyChallenge,
            progress: Math.max(
              0,
              Math.min(
                parsed.dailyChallenge.target,
                Math.floor(Number(parsed.dailyChallenge.progress) || 0),
              ),
            ),
            claimed: Boolean(parsed.dailyChallenge.claimed),
          },
          allClearClaimed: Boolean(parsed.allClearClaimed),
          challengeStreak: carriedStreak,
          lastStreakDate: carriedStreakDate,
        };
      }
    }
  } catch {
    // fall through to fresh daily set
  }

  // Keep streak only if completed yesterday
  const validStreak =
    carriedStreakDate === today || carriedStreakDate === yesterday ? carriedStreak : 0;

  const picked = pickDailySet(today);
  const fresh: DailyMissionsState = {
    dateKey: today,
    missions: picked.missions,
    dailyChallenge: picked.dailyChallenge,
    allClearClaimed: false,
    challengeStreak: validStreak,
    lastStreakDate: carriedStreakDate,
  };
  saveDailyMissions(fresh);
  return fresh;
}

export function saveDailyMissions(state: DailyMissionsState): void {
  try {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function advanceMetric(
  metric: MissionMetric,
  current: number,
  target: number,
  stats: RunMissionStats,
): number {
  const trotros = Math.max(0, Math.floor(stats.trotrosDodged ?? 0));
  const gifts = Math.max(0, Math.floor(stats.giftsOpened ?? 0));

  switch (metric) {
    case 'coins':
      return Math.min(target, current + stats.runCoins);
    case 'powerups':
      return Math.min(target, current + stats.powerUpsUsed);
    case 'runs':
      return Math.min(target, current + 1);
    case 'trotros':
      return Math.min(target, current + trotros);
    case 'gifts':
      return Math.min(target, current + gifts);
    case 'score':
      return Math.min(target, Math.max(current, stats.score));
    case 'seconds':
      return Math.min(target, Math.max(current, Math.floor(stats.elapsedSeconds)));
    case 'combo':
      return Math.min(target, Math.max(current, stats.maxCombo));
  }
}

export function countReadyMissionRewards(state: DailyMissionsState): number {
  const readyMissions = state.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
  const readyChallenge =
    !state.dailyChallenge.claimed && state.dailyChallenge.progress >= state.dailyChallenge.target
      ? 1
      : 0;
  const readyAllClear =
    !state.allClearClaimed && state.missions.every((m) => m.progress >= m.target) ? 1 : 0;
  return readyMissions + readyChallenge + readyAllClear;
}

export function applyRunToDailyMissions(stats: RunMissionStats): {
  state: DailyMissionsState;
  newlyCompleted: number;
} {
  const state = loadDailyMissions();
  let newlyCompleted = 0;

  const updatedMissions = state.missions.map((m) => {
    if (m.claimed) return m;
    const wasDone = m.progress >= m.target;
    const nextProgress = advanceMetric(m.metric, m.progress, m.target, stats);
    if (!wasDone && nextProgress >= m.target) newlyCompleted++;
    return { ...m, progress: nextProgress };
  });

  let updatedChallenge = state.dailyChallenge;
  if (!updatedChallenge.claimed) {
    const wasDone = updatedChallenge.progress >= updatedChallenge.target;
    const nextProgress = advanceMetric(
      updatedChallenge.metric,
      updatedChallenge.progress,
      updatedChallenge.target,
      stats,
    );
    if (!wasDone && nextProgress >= updatedChallenge.target) newlyCompleted++;
    updatedChallenge = { ...updatedChallenge, progress: nextProgress };
  }

  const nextState: DailyMissionsState = {
    ...state,
    missions: updatedMissions,
    dailyChallenge: updatedChallenge,
  };
  saveDailyMissions(nextState);
  return { state: nextState, newlyCompleted };
}
