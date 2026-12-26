export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export type AchievementMetric =
  | 'totalRuns'
  | 'totalTrotros'
  | 'totalSeconds'
  | 'longestRun'
  | 'totalCoins'
  | 'totalGifts'
  | 'bestCombo'
  | 'bestScore'
  | 'raceWins'
  | 'totalPowerUps'
  | 'bossesDefeated'
  | 'flawlessBossKos';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tier: AchievementTier;
  metric: AchievementMetric;
  target: number;
  reward: number;
  unit?: string; // e.g. 's', 'pts', 'x'
}

export interface CareerStats {
  totalRuns: number;
  totalTrotros: number;
  totalObstacles: number;
  totalSeconds: number;
  longestRun: number;
  totalCoins: number;
  totalGifts: number;
  totalPowerUps: number;
  bestCombo: number;
  bestScore: number;
  raceWins: number;
  bossesDefeated: number;
  flawlessBossKos: number;
}

export interface AchievementsState {
  stats: CareerStats;
  claimedIds: string[];
}

export interface RunAchievementInput {
  score: number;
  runCoins: number;
  powerUpsUsed: number;
  elapsedSeconds: number;
  maxCombo: number;
  trotrosDodged: number;
  obstaclesDodged: number;
  giftsOpened: number;
  bossesDefeated?: number;
  flawlessBossKos?: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_sprint',
    title: 'First Sprint',
    description: 'Complete your very first campus run',
    tier: 'bronze',
    metric: 'totalRuns',
    target: 1,
    reward: 35,
  },
  {
    id: 'trotro_25',
    title: 'Trotro Dodger',
    description: 'Dodge 25 speeding Trotros',
    tier: 'bronze',
    metric: 'totalTrotros',
    target: 25,
    reward: 65,
  },
  {
    id: 'trotro_150',
    title: 'Trotro Tactician',
    description: 'Dodge 150 Trotros across your runs',
    tier: 'silver',
    metric: 'totalTrotros',
    target: 150,
    reward: 160,
  },
  {
    id: 'trotro_500',
    title: 'Trotro Legend',
    description: 'Dodged 500 Trotros like a true pro',
    tier: 'gold',
    metric: 'totalTrotros',
    target: 500,
    reward: 350,
  },
  {
    id: 'survive_2m',
    title: 'Campus Warmup',
    description: 'Survive 2 minutes total on the road',
    tier: 'bronze',
    metric: 'totalSeconds',
    target: 120,
    reward: 55,
    unit: 's',
  },
  {
    id: 'survive_10m',
    title: 'Ten-Minute Survivor',
    description: 'Survived 10 minutes total running from the lecturer',
    tier: 'gold',
    metric: 'totalSeconds',
    target: 600,
    reward: 280,
    unit: 's',
  },
  {
    id: 'iron_lungs',
    title: 'Iron Lungs',
    description: 'Survive 3 minutes in a single run',
    tier: 'platinum',
    metric: 'longestRun',
    target: 180,
    reward: 320,
    unit: 's',
  },
  {
    id: 'coins_250',
    title: 'Pocket Change',
    description: 'Collect 250 lifetime gold coins',
    tier: 'bronze',
    metric: 'totalCoins',
    target: 250,
    reward: 75,
  },
  {
    id: 'coins_2500',
    title: 'Campus Tycoon',
    description: 'Collect 2,500 lifetime gold coins',
    tier: 'gold',
    metric: 'totalCoins',
    target: 2500,
    reward: 300,
  },
  {
    id: 'gifts_10',
    title: 'Gift Hunter',
    description: 'Unwrap 10 rare Mystery Gift Boxes',
    tier: 'silver',
    metric: 'totalGifts',
    target: 10,
    reward: 150,
  },
  {
    id: 'powerups_25',
    title: 'Power Junkie',
    description: 'Activate 25 power-ups across your runs',
    tier: 'silver',
    metric: 'totalPowerUps',
    target: 25,
    reward: 140,
  },
  {
    id: 'combo_5',
    title: 'Combo Spark',
    description: 'Reach a x5 coin combo in a single run',
    tier: 'silver',
    metric: 'bestCombo',
    target: 5,
    reward: 120,
    unit: 'x',
  },
  {
    id: 'score_5000',
    title: 'High Scorer',
    description: 'Score 5,000 points in one run',
    tier: 'gold',
    metric: 'bestScore',
    target: 5000,
    reward: 240,
    unit: 'pts',
  },
  {
    id: 'score_12000',
    title: 'Hall of Fame',
    description: 'Score 12,000 points in a single legendary run',
    tier: 'platinum',
    metric: 'bestScore',
    target: 12000,
    reward: 480,
    unit: 'pts',
  },
  {
    id: 'race_winner',
    title: 'Track Champion',
    description: 'Win a live Multiplayer Race',
    tier: 'silver',
    metric: 'raceWins',
    target: 1,
    reward: 200,
  },
  {
    id: 'boss_ko_1',
    title: 'First KO',
    description: 'Knock out the Lecturer in a Boss Face-Off',
    tier: 'silver',
    metric: 'bossesDefeated',
    target: 1,
    reward: 220,
  },
  {
    id: 'boss_ko_3',
    title: 'Exam Crusher',
    description: 'Knock out the Lecturer 3 times',
    tier: 'gold',
    metric: 'bossesDefeated',
    target: 3,
    reward: 380,
  },
  {
    id: 'boss_flawless',
    title: "Dean's Nightmare",
    description: 'KO the Lecturer without taking a single hit',
    tier: 'platinum',
    metric: 'flawlessBossKos',
    target: 1,
    reward: 500,
  },
];

const ACHIEVEMENTS_KEY = 'campus_runner_achievements_v1';

const EMPTY_STATS: CareerStats = {
  totalRuns: 0,
  totalTrotros: 0,
  totalObstacles: 0,
  totalSeconds: 0,
  longestRun: 0,
  totalCoins: 0,
  totalGifts: 0,
  totalPowerUps: 0,
  bestCombo: 0,
  bestScore: 0,
  raceWins: 0,
  bossesDefeated: 0,
  flawlessBossKos: 0,
};

function safeInt(v: unknown): number {
  const n = Math.floor(Number(v) || 0);
  return Math.max(0, Number.isFinite(n) ? n : 0);
}

export function loadAchievements(): AchievementsState {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return { stats: { ...EMPTY_STATS }, claimedIds: [] };
    const parsed = JSON.parse(raw) as Partial<AchievementsState>;
    const s = parsed.stats ?? ({} as Partial<CareerStats>);
    const validIds = new Set(ACHIEVEMENTS.map((a) => a.id));
    const claimedIds = Array.isArray(parsed.claimedIds)
      ? parsed.claimedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : [];
    return {
      stats: {
        totalRuns: safeInt(s.totalRuns),
        totalTrotros: safeInt(s.totalTrotros),
        totalObstacles: safeInt(s.totalObstacles),
        totalSeconds: safeInt(s.totalSeconds),
        longestRun: safeInt(s.longestRun),
        totalCoins: safeInt(s.totalCoins),
        totalGifts: safeInt(s.totalGifts),
        totalPowerUps: safeInt(s.totalPowerUps),
        bestCombo: safeInt(s.bestCombo),
        bestScore: safeInt(s.bestScore),
        raceWins: safeInt(s.raceWins),
        bossesDefeated: safeInt(s.bossesDefeated),
        flawlessBossKos: safeInt(s.flawlessBossKos),
      },
      claimedIds: Array.from(new Set(claimedIds)),
    };
  } catch {
    return { stats: { ...EMPTY_STATS }, claimedIds: [] };
  }
}

export function saveAchievements(state: AchievementsState): void {
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getAchievementProgress(def: AchievementDef, stats: CareerStats): number {
  return Math.min(def.target, Math.max(0, stats[def.metric] ?? 0));
}

export function countClaimableAchievements(state: AchievementsState): number {
  return ACHIEVEMENTS.filter(
    (def) =>
      !state.claimedIds.includes(def.id) && getAchievementProgress(def, state.stats) >= def.target,
  ).length;
}

export function applyRunToAchievements(input: RunAchievementInput): {
  state: AchievementsState;
  newlyUnlocked: AchievementDef[];
} {
  const prev = loadAchievements();
  const nextStats: CareerStats = {
    totalRuns: prev.stats.totalRuns + 1,
    totalTrotros: prev.stats.totalTrotros + safeInt(input.trotrosDodged),
    totalObstacles: prev.stats.totalObstacles + safeInt(input.obstaclesDodged),
    totalSeconds: prev.stats.totalSeconds + safeInt(input.elapsedSeconds),
    longestRun: Math.max(prev.stats.longestRun, safeInt(input.elapsedSeconds)),
    totalCoins: prev.stats.totalCoins + safeInt(input.runCoins),
    totalGifts: prev.stats.totalGifts + safeInt(input.giftsOpened),
    totalPowerUps: prev.stats.totalPowerUps + safeInt(input.powerUpsUsed),
    bestCombo: Math.max(prev.stats.bestCombo, safeInt(input.maxCombo)),
    bestScore: Math.max(prev.stats.bestScore, safeInt(input.score)),
    raceWins: prev.stats.raceWins,
    bossesDefeated: prev.stats.bossesDefeated + safeInt(input.bossesDefeated),
    flawlessBossKos: prev.stats.flawlessBossKos + safeInt(input.flawlessBossKos),
  };

  const newlyUnlocked = ACHIEVEMENTS.filter((def) => {
    const wasDone = getAchievementProgress(def, prev.stats) >= def.target;
    const isDone = getAchievementProgress(def, nextStats) >= def.target;
    return !wasDone && isDone;
  });

  const nextState: AchievementsState = {
    stats: nextStats,
    claimedIds: prev.claimedIds,
  };
  saveAchievements(nextState);
  return { state: nextState, newlyUnlocked };
}

export function recordRaceWinAchievement(): {
  state: AchievementsState;
  newlyUnlocked: AchievementDef[];
} {
  const prev = loadAchievements();
  const nextStats: CareerStats = {
    ...prev.stats,
    raceWins: prev.stats.raceWins + 1,
  };
  const newlyUnlocked = ACHIEVEMENTS.filter((def) => {
    const wasDone = getAchievementProgress(def, prev.stats) >= def.target;
    const isDone = getAchievementProgress(def, nextStats) >= def.target;
    return !wasDone && isDone;
  });
  const nextState: AchievementsState = {
    stats: nextStats,
    claimedIds: prev.claimedIds,
  };
  saveAchievements(nextState);
  return { state: nextState, newlyUnlocked };
}

export function claimAchievementReward(achievementId: string): {
  state: AchievementsState;
  reward: number;
} {
  const prev = loadAchievements();
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return { state: prev, reward: 0 };
  if (prev.claimedIds.includes(def.id)) return { state: prev, reward: 0 };
  if (getAchievementProgress(def, prev.stats) < def.target) return { state: prev, reward: 0 };

  const nextState: AchievementsState = {
    stats: prev.stats,
    claimedIds: [...prev.claimedIds, def.id],
  };
  saveAchievements(nextState);
  return { state: nextState, reward: def.reward };
}
