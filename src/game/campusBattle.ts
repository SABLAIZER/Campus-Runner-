export type GhanaSchoolId = 'atu' | 'ug' | 'knust' | 'ucc' | 'ashesi' | 'upsa';

export interface GhanaSchool {
  id: GhanaSchoolId;
  shortName: string;
  name: string;
  accentHex: string;
  secondaryHex: string;
  badgeBg: string;
  baseWeeklyPoints: number;
}

export const GHANA_SCHOOLS: GhanaSchool[] = [
  {
    id: 'atu',
    shortName: 'ATU',
    name: 'Accra Technical University',
    accentHex: '#f59e0b',
    secondaryHex: '#1d4ed8',
    badgeBg: 'from-amber-500/25 to-blue-600/25',
    baseWeeklyPoints: 148500,
  },
  {
    id: 'ug',
    shortName: 'UG',
    name: 'University of Ghana (Legon)',
    accentHex: '#3b82f6',
    secondaryHex: '#eab308',
    badgeBg: 'from-blue-500/25 to-amber-500/25',
    baseWeeklyPoints: 156200,
  },
  {
    id: 'knust',
    shortName: 'KNUST',
    name: 'KNUST (Kumasi)',
    accentHex: '#10b981',
    secondaryHex: '#fbbf24',
    badgeBg: 'from-emerald-500/25 to-amber-500/25',
    baseWeeklyPoints: 151900,
  },
  {
    id: 'ucc',
    shortName: 'UCC',
    name: 'University of Cape Coast',
    accentHex: '#06b6d4',
    secondaryHex: '#2563eb',
    badgeBg: 'from-cyan-500/25 to-blue-600/25',
    baseWeeklyPoints: 129400,
  },
  {
    id: 'ashesi',
    shortName: 'Ashesi',
    name: 'Ashesi University',
    accentHex: '#f43f5e',
    secondaryHex: '#f8fafc',
    badgeBg: 'from-rose-500/25 to-slate-400/20',
    baseWeeklyPoints: 118800,
  },
  {
    id: 'upsa',
    shortName: 'UPSA',
    name: 'UPSA (Accra)',
    accentHex: '#8b5cf6',
    secondaryHex: '#f59e0b',
    badgeBg: 'from-violet-500/25 to-amber-500/25',
    baseWeeklyPoints: 124600,
  },
];

const STORAGE_KEY = 'campus_runner_school_battle_v1';

export interface CampusBattleState {
  weekKey: string;
  selectedSchoolId: GhanaSchoolId;
  schoolBonusPoints: Record<GhanaSchoolId, number>;
  playerPoints: number;
  runsCount: number;
}

export interface CampusStanding extends GhanaSchool {
  totalPoints: number;
  playerBonus: number;
  isSelected: boolean;
  rank: number;
}

function getIsoWeekKey(date = new Date()): string {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekResetLabel(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  if (daysUntilMonday === 1) return 'Resets tomorrow';
  return `Resets in ${daysUntilMonday} days`;
}

function emptyBonusMap(): Record<GhanaSchoolId, number> {
  return { atu: 0, ug: 0, knust: 0, ucc: 0, ashesi: 0, upsa: 0 };
}

function createFreshState(selectedSchoolId: GhanaSchoolId = 'atu'): CampusBattleState {
  return {
    weekKey: getIsoWeekKey(),
    selectedSchoolId,
    schoolBonusPoints: emptyBonusMap(),
    playerPoints: 0,
    runsCount: 0,
  };
}

function isValidSchoolId(val: unknown): val is GhanaSchoolId {
  return typeof val === 'string' && GHANA_SCHOOLS.some((s) => s.id === val);
}

/** Deterministic weekly drift so rival campuses feel alive without drifting mid-session. */
function weekSeededRivalOffset(schoolId: GhanaSchoolId, weekKey: string): number {
  let hash = 0;
  const seed = `${weekKey}:${schoolId}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 24000;
}

export function loadCampusBattle(): CampusBattleState {
  const currentWeek = getIsoWeekKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshState();
    const parsed = JSON.parse(raw) as Partial<CampusBattleState>;
    const selectedSchoolId = isValidSchoolId(parsed.selectedSchoolId)
      ? parsed.selectedSchoolId
      : 'atu';
    if (parsed.weekKey !== currentWeek) {
      const fresh = createFreshState(selectedSchoolId);
      saveCampusBattle(fresh);
      return fresh;
    }
    const bonuses = emptyBonusMap();
    if (parsed.schoolBonusPoints && typeof parsed.schoolBonusPoints === 'object') {
      for (const s of GHANA_SCHOOLS) {
        const v = parsed.schoolBonusPoints[s.id];
        bonuses[s.id] = typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
      }
    }
    return {
      weekKey: currentWeek,
      selectedSchoolId,
      schoolBonusPoints: bonuses,
      playerPoints:
        typeof parsed.playerPoints === 'number' && Number.isFinite(parsed.playerPoints)
          ? Math.max(0, Math.floor(parsed.playerPoints))
          : 0,
      runsCount:
        typeof parsed.runsCount === 'number' && Number.isFinite(parsed.runsCount)
          ? Math.max(0, Math.floor(parsed.runsCount))
          : 0,
    };
  } catch {
    return createFreshState();
  }
}

function saveCampusBattle(state: CampusBattleState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function selectHomeSchool(schoolId: GhanaSchoolId): CampusBattleState {
  const state = loadCampusBattle();
  state.selectedSchoolId = schoolId;
  saveCampusBattle(state);
  return state;
}

export function recordSchoolBattlePoints(runScore: number): CampusBattleState {
  const state = loadCampusBattle();
  const points = Math.max(0, Math.floor(runScore));
  if (points <= 0) return state;
  state.schoolBonusPoints[state.selectedSchoolId] =
    (state.schoolBonusPoints[state.selectedSchoolId] || 0) + points;
  state.playerPoints += points;
  state.runsCount += 1;
  saveCampusBattle(state);
  return state;
}

export function getSortedCampusStandings(stateInput?: CampusBattleState): CampusStanding[] {
  const state = stateInput ?? loadCampusBattle();
  const dayProgress = Math.min(1, ((new Date().getDay() || 7) - 1 + 0.5) / 7);

  const list = GHANA_SCHOOLS.map((school) => {
    const weeklyRivalNoise = weekSeededRivalOffset(school.id, state.weekKey);
    const liveBase = Math.round(school.baseWeeklyPoints * (0.45 + dayProgress * 0.55) + weeklyRivalNoise);
    const playerBonus = state.schoolBonusPoints[school.id] || 0;
    return {
      ...school,
      totalPoints: liveBase + playerBonus,
      playerBonus,
      isSelected: school.id === state.selectedSchoolId,
      rank: 0,
    };
  });

  list.sort((a, b) => b.totalPoints - a.totalPoints);
  return list.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}
