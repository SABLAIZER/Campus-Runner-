import type { PowerUpKind } from './CampusRunnerEngine';
import { getTodayKey } from './progression';

export interface LoginStreakRewardDef {
  day: number; // 1..7
  coins: number;
  powerUps: PowerUpKind[];
  label: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
}

export const LOGIN_STREAK_REWARDS: readonly LoginStreakRewardDef[] = [
  {
    day: 1,
    coins: 50,
    powerUps: [],
    label: 'Day 1 Welcome',
    rarity: 'Common',
  },
  {
    day: 2,
    coins: 80,
    powerUps: ['speed'],
    label: 'Turbo Start',
    rarity: 'Uncommon',
  },
  {
    day: 3,
    coins: 120,
    powerUps: ['magnet'],
    label: 'Magnet Boost',
    rarity: 'Uncommon',
  },
  {
    day: 4,
    coins: 175,
    powerUps: ['freeze'],
    label: 'Rare Freeze',
    rarity: 'Rare',
  },
  {
    day: 5,
    coins: 250,
    powerUps: ['speed', 'magnet'],
    label: 'Duo Pack',
    rarity: 'Rare',
  },
  {
    day: 6,
    coins: 350,
    powerUps: ['freeze', 'freeze'],
    label: 'Double Freeze',
    rarity: 'Epic',
  },
  {
    day: 7,
    coins: 600,
    powerUps: ['speed', 'magnet', 'freeze'],
    label: 'Mega Jackpot',
    rarity: 'Legendary',
  },
];

export const MAX_STREAK_STASH = 12;
const STREAK_STORAGE_KEY = 'campus_runner_login_streak_v1';
const VALID_POWER_UPS = new Set<PowerUpKind>(['speed', 'magnet', 'freeze']);

export interface LoginStreakState {
  streakDay: number; // 0 before any claim, 1..7 after claiming
  lastClaimDate: string | null; // UTC YYYY-MM-DD
  powerUpStash: PowerUpKind[]; // earned power-ups waiting for the next run
}

export interface LoginStreakStatus {
  state: LoginStreakState;
  canClaimToday: boolean;
  nextClaimDay: number; // 1..7
  streakResetNotice: boolean;
  completedDays: number; // 0..7 visually filled for current cycle
}

function getYesterdayKey(): string {
  const now = new Date(Date.now() - 86_400_000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizePowerUpStash(raw: unknown): PowerUpKind[] {
  if (!Array.isArray(raw)) return [];
  const out: PowerUpKind[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_POWER_UPS.has(item as PowerUpKind)) {
      out.push(item as PowerUpKind);
      if (out.length >= MAX_STREAK_STASH) break;
    }
  }
  return out;
}

export function sanitizeStreakDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
}

export function sanitizeStreakDay(raw: unknown): number {
  const n = Math.floor(Number(raw) || 0);
  return Math.max(0, Math.min(7, n));
}

export function loadLoginStreak(): LoginStreakState {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) {
      return { streakDay: 0, lastClaimDate: null, powerUpStash: [] };
    }
    const parsed = JSON.parse(raw) as Partial<LoginStreakState>;
    return {
      streakDay: sanitizeStreakDay(parsed.streakDay),
      lastClaimDate: sanitizeStreakDate(parsed.lastClaimDate),
      powerUpStash: sanitizePowerUpStash(parsed.powerUpStash),
    };
  } catch {
    return { streakDay: 0, lastClaimDate: null, powerUpStash: [] };
  }
}

export function saveLoginStreak(state: LoginStreakState): void {
  try {
    localStorage.setItem(
      STREAK_STORAGE_KEY,
      JSON.stringify({
        streakDay: sanitizeStreakDay(state.streakDay),
        lastClaimDate: sanitizeStreakDate(state.lastClaimDate),
        powerUpStash: sanitizePowerUpStash(state.powerUpStash),
      }),
    );
  } catch {
    // ignore storage quota errors
  }
}

export function mergeCloudLoginStreak(cloud: {
  loginStreakDay?: number;
  lastLoginRewardDate?: string | null;
  streakPowerUps?: PowerUpKind[];
}): LoginStreakState {
  const local = loadLoginStreak();
  const cloudDate = sanitizeStreakDate(cloud.lastLoginRewardDate);
  const cloudDay = sanitizeStreakDay(cloud.loginStreakDay);
  const cloudStash = sanitizePowerUpStash(cloud.streakPowerUps);

  if (cloudDate && (!local.lastClaimDate || cloudDate > local.lastClaimDate)) {
    const merged: LoginStreakState = {
      streakDay: cloudDay,
      lastClaimDate: cloudDate,
      powerUpStash: cloudStash,
    };
    saveLoginStreak(merged);
    return merged;
  }

  if (local.lastClaimDate && cloudDate === local.lastClaimDate) {
    const merged: LoginStreakState = {
      streakDay: Math.max(local.streakDay, cloudDay),
      lastClaimDate: local.lastClaimDate,
      powerUpStash: local.powerUpStash.length > 0 ? local.powerUpStash : cloudStash,
    };
    saveLoginStreak(merged);
    return merged;
  }

  return local;
}

export function getLoginStreakStatus(stateInput?: LoginStreakState): LoginStreakStatus {
  const state = stateInput ?? loadLoginStreak();
  const today = getTodayKey();
  const yesterday = getYesterdayKey();

  if (state.lastClaimDate === today) {
    const day = Math.max(1, Math.min(7, state.streakDay));
    return {
      state,
      canClaimToday: false,
      nextClaimDay: day >= 7 ? 1 : day + 1,
      streakResetNotice: false,
      completedDays: day,
    };
  }

  if (state.lastClaimDate === yesterday && state.streakDay >= 1) {
    const nextDay = state.streakDay >= 7 ? 1 : state.streakDay + 1;
    const completedDays = state.streakDay >= 7 ? 0 : state.streakDay;
    return {
      state,
      canClaimToday: true,
      nextClaimDay: nextDay,
      streakResetNotice: false,
      completedDays,
    };
  }

  // First time ever OR missed at least one full UTC day
  const missedDay = Boolean(state.lastClaimDate && state.streakDay >= 1);
  return {
    state,
    canClaimToday: true,
    nextClaimDay: 1,
    streakResetNotice: missedDay,
    completedDays: 0,
  };
}

export function claimTodayLoginReward(): {
  claimed: boolean;
  reward: LoginStreakRewardDef | null;
  state: LoginStreakState;
} {
  const status = getLoginStreakStatus();
  if (!status.canClaimToday) {
    return { claimed: false, reward: null, state: status.state };
  }

  const reward = LOGIN_STREAK_REWARDS[status.nextClaimDay - 1];
  const nextStash = sanitizePowerUpStash([
    ...status.state.powerUpStash,
    ...reward.powerUps,
  ]);
  const nextState: LoginStreakState = {
    streakDay: reward.day,
    lastClaimDate: getTodayKey(),
    powerUpStash: nextStash,
  };
  saveLoginStreak(nextState);
  return { claimed: true, reward, state: nextState };
}

export function consumeStreakPowerUps(maxCount: number): {
  taken: PowerUpKind[];
  state: LoginStreakState;
} {
  const state = loadLoginStreak();
  if (state.powerUpStash.length === 0 || maxCount <= 0) {
    return { taken: [], state };
  }
  const taken = state.powerUpStash.slice(0, maxCount);
  const remaining = state.powerUpStash.slice(taken.length);
  const nextState: LoginStreakState = { ...state, powerUpStash: remaining };
  saveLoginStreak(nextState);
  return { taken, state: nextState };
}

export function getPowerUpDisplayName(kind: PowerUpKind): string {
  if (kind === 'speed') return 'Energy Drink';
  if (kind === 'magnet') return 'Coin Magnet';
  return 'Time Freeze';
}

export function formatTimeUntilNextUtcDay(): string {
  const now = new Date();
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, nextMidnight - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}
