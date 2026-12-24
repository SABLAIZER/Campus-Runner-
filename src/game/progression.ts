export type UpgradeKind = 'speed' | 'magnet' | 'freeze';

export interface PowerUpUpgradeState {
  speed: number; // 1..5
  magnet: number; // 1..5
  freeze: number; // 1..5
}

export const MAX_UPGRADE_LEVEL = 5;
export const UPGRADE_COSTS = [0, 50, 100, 175, 275] as const; // index = currentLevel (1..4 -> cost to reach next)

export const SPEED_DURATIONS = [7.0, 9.0, 11.0, 13.0, 15.0] as const;
export const MAGNET_DURATIONS = [10.0, 12.5, 15.0, 17.5, 20.0] as const;
export const FREEZE_DURATIONS = [7.0, 9.0, 11.0, 13.0, 15.0] as const;

export type MissionMetric = 'coins' | 'score' | 'powerups' | 'seconds' | 'runs' | 'combo';

export interface DailyMission {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMission[];
}

export interface RunMissionStats {
  runCoins: number;
  score: number;
  powerUpsUsed: number;
  elapsedSeconds: number;
  maxCombo: number;
}

const UPGRADES_KEY = 'campus_runner_upgrades_v1';
const MISSIONS_KEY = 'campus_runner_daily_missions_v1';

const MISSION_POOL: Omit<DailyMission, 'progress' | 'claimed'>[] = [
  { id: 'coins_35', title: 'Collect 35 gold coins', metric: 'coins', target: 35, reward: 55 },
  { id: 'coins_75', title: 'Collect 75 gold coins', metric: 'coins', target: 75, reward: 95 },
  { id: 'score_1200', title: 'Score 1,200 pts in one run', metric: 'score', target: 1200, reward: 70 },
  { id: 'score_2500', title: 'Score 2,500 pts in one run', metric: 'score', target: 2500, reward: 120 },
  { id: 'powerups_2', title: 'Activate 2 power-ups', metric: 'powerups', target: 2, reward: 65 },
  { id: 'powerups_4', title: 'Activate 4 power-ups', metric: 'powerups', target: 4, reward: 110 },
  { id: 'seconds_45', title: 'Survive 45s in one run', metric: 'seconds', target: 45, reward: 60 },
  { id: 'seconds_90', title: 'Survive 90s in one run', metric: 'seconds', target: 90, reward: 115 },
  { id: 'runs_3', title: 'Finish 3 campus runs', metric: 'runs', target: 3, reward: 50 },
  { id: 'combo_4', title: 'Hit a x4 coin combo', metric: 'combo', target: 4, reward: 80 },
];

export function getTodayKey(): string {
  const now = new Date();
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

function pickDailyMissions(dateKey: string): DailyMission[] {
  const seed = hashSeed(dateKey);
  const chosen: DailyMission[] = [];
  const used = new Set<string>();
  const usedMetrics = new Set<MissionMetric>();

  let offset = 0;
  while (chosen.length < 3 && offset < MISSION_POOL.length * 2) {
    const idx = (seed + offset * 3) % MISSION_POOL.length;
    const candidate = MISSION_POOL[idx];
    offset++;
    if (used.has(candidate.id) || usedMetrics.has(candidate.metric)) continue;
    used.add(candidate.id);
    usedMetrics.add(candidate.metric);
    chosen.push({ ...candidate, progress: 0, claimed: false });
  }
  return chosen;
}

export function loadPowerUpUpgrades(): PowerUpUpgradeState {
  const fallback: PowerUpUpgradeState = { speed: 1, magnet: 1, freeze: 1 };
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
  return FREEZE_DURATIONS[lv - 1];
}

export function loadDailyMissions(): DailyMissionsState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(MISSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyMissionsState>;
      if (parsed.dateKey === today && Array.isArray(parsed.missions) && parsed.missions.length === 3) {
        return {
          dateKey: today,
          missions: parsed.missions.map((m) => ({
            ...m,
            progress: Math.max(0, Math.min(m.target, Math.floor(Number(m.progress) || 0))),
            claimed: Boolean(m.claimed),
          })),
        };
      }
    }
  } catch {
    // fall through to fresh daily set
  }
  const fresh: DailyMissionsState = { dateKey: today, missions: pickDailyMissions(today) };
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

export function applyRunToDailyMissions(stats: RunMissionStats): {
  state: DailyMissionsState;
  newlyCompleted: number;
} {
  const state = loadDailyMissions();
  let newlyCompleted = 0;

  const updated = state.missions.map((m) => {
    if (m.claimed) return m;
    const wasDone = m.progress >= m.target;
    let nextProgress = m.progress;

    if (m.metric === 'coins') {
      nextProgress = Math.min(m.target, m.progress + stats.runCoins);
    } else if (m.metric === 'powerups') {
      nextProgress = Math.min(m.target, m.progress + stats.powerUpsUsed);
    } else if (m.metric === 'runs') {
      nextProgress = Math.min(m.target, m.progress + 1);
    } else if (m.metric === 'score') {
      nextProgress = Math.min(m.target, Math.max(m.progress, stats.score));
    } else if (m.metric === 'seconds') {
      nextProgress = Math.min(m.target, Math.max(m.progress, Math.floor(stats.elapsedSeconds)));
    } else if (m.metric === 'combo') {
      nextProgress = Math.min(m.target, Math.max(m.progress, stats.maxCombo));
    }

    if (!wasDone && nextProgress >= m.target) {
      newlyCompleted++;
    }
    return { ...m, progress: nextProgress };
  });

  const nextState: DailyMissionsState = { dateKey: state.dateKey, missions: updated };
  saveDailyMissions(nextState);
  return { state: nextState, newlyCompleted };
}
