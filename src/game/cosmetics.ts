export type HoverboardStyleId =
  | 'classic_gold'
  | 'neon_cyan'
  | 'crimson_boss'
  | 'ghana_prism'
  | 'accra_sunset'
  | 'emerald_tek';
export type TrailStyleId =
  | 'none'
  | 'gold_sparks'
  | 'emerald_rush'
  | 'boss_fire'
  | 'electric_cyan'
  | 'sunset_pulse';
export type PreRunBoostId = 'head_start' | 'bonus_shield' | 'double_score';

export interface HoverboardStyleDef {
  id: HoverboardStyleId;
  name: string;
  subtitle: string;
  cost: number;
  unlockRequirement?: 'boss_ko';
  deckHex: number;
  stripeHex: number;
  stripeEmissiveHex: number;
  glowHex: number;
  finHex: number;
  swatchPrimary: string;
  swatchSecondary: string;
}

export interface TrailStyleDef {
  id: TrailStyleId;
  name: string;
  subtitle: string;
  cost: number;
  unlockRequirement?: 'boss_ko';
  particleColor: 'gold' | 'green' | 'blue' | 'red';
  swatchPrimary: string;
  swatchSecondary: string;
}

export interface PreRunBoostDef {
  id: PreRunBoostId;
  name: string;
  subtitle: string;
  cost: number;
  accent: string;
}

export const HOVERBOARD_STYLES: HoverboardStyleDef[] = [
  {
    id: 'classic_gold',
    name: 'Classic Gold',
    subtitle: 'Midnight deck with gold stripe',
    cost: 0,
    deckHex: 0x0f172a,
    stripeHex: 0xfacc15,
    stripeEmissiveHex: 0xf59e0b,
    glowHex: 0x22d3ee,
    finHex: 0x06b6d4,
    swatchPrimary: '#0f172a',
    swatchSecondary: '#facc15',
  },
  {
    id: 'neon_cyan',
    name: 'Cyber Cyan',
    subtitle: 'Electric arc thrusters',
    cost: 280,
    deckHex: 0x082f49,
    stripeHex: 0x38bdf8,
    stripeEmissiveHex: 0x06b6d4,
    glowHex: 0x67e8f9,
    finHex: 0x22d3ee,
    swatchPrimary: '#082f49',
    swatchSecondary: '#38bdf8',
  },
  {
    id: 'ghana_prism',
    name: 'Black Star Prism',
    subtitle: 'Emerald, gold & crimson fins',
    cost: 520,
    deckHex: 0x064e3b,
    stripeHex: 0xfacc15,
    stripeEmissiveHex: 0xeab308,
    glowHex: 0x34d399,
    finHex: 0xef4444,
    swatchPrimary: '#064e3b',
    swatchSecondary: '#ef4444',
  },
  {
    id: 'crimson_boss',
    name: 'Dean Slayer',
    subtitle: 'KO the Lecturer once to unlock',
    cost: 0,
    unlockRequirement: 'boss_ko',
    deckHex: 0x450a0a,
    stripeHex: 0xfb7185,
    stripeEmissiveHex: 0xe11d48,
    glowHex: 0xfacc15,
    finHex: 0xf97316,
    swatchPrimary: '#450a0a',
    swatchSecondary: '#fb7185',
  },
  {
    id: 'accra_sunset',
    name: 'Accra Sunset',
    subtitle: 'Orange glow & golden rails',
    cost: 420,
    deckHex: 0x7c2d12,
    stripeHex: 0xfb923c,
    stripeEmissiveHex: 0xea580c,
    glowHex: 0xfde047,
    finHex: 0xf59e0b,
    swatchPrimary: '#7c2d12',
    swatchSecondary: '#fb923c',
  },
  {
    id: 'emerald_tek',
    name: 'Tech Matrix',
    subtitle: 'Forest deck & lime plasma',
    cost: 680,
    deckHex: 0x052e16,
    stripeHex: 0x4ade80,
    stripeEmissiveHex: 0x16a34a,
    glowHex: 0xa3e635,
    finHex: 0x22c55e,
    swatchPrimary: '#052e16',
    swatchSecondary: '#4ade80',
  },
];

export const TRAIL_STYLES: TrailStyleDef[] = [
  {
    id: 'none',
    name: 'Clean Run',
    subtitle: 'No extra trail sparks',
    cost: 0,
    particleColor: 'gold',
    swatchPrimary: '#334155',
    swatchSecondary: '#64748b',
  },
  {
    id: 'gold_sparks',
    name: 'Gold Sparks',
    subtitle: 'Warm coin sparkles behind you',
    cost: 180,
    particleColor: 'gold',
    swatchPrimary: '#f59e0b',
    swatchSecondary: '#fef08a',
  },
  {
    id: 'emerald_rush',
    name: 'Emerald Rush',
    subtitle: 'Green campus speed motes',
    cost: 340,
    particleColor: 'green',
    swatchPrimary: '#10b981',
    swatchSecondary: '#6ee7b7',
  },
  {
    id: 'boss_fire',
    name: 'Boss Blaze',
    subtitle: 'KO the Lecturer once to unlock',
    cost: 0,
    unlockRequirement: 'boss_ko',
    particleColor: 'red',
    swatchPrimary: '#e11d48',
    swatchSecondary: '#fb923c',
  },
  {
    id: 'electric_cyan',
    name: 'Electric Cyan',
    subtitle: 'Cool neon streaks on every lane',
    cost: 290,
    particleColor: 'blue',
    swatchPrimary: '#0284c7',
    swatchSecondary: '#67e8f9',
  },
  {
    id: 'sunset_pulse',
    name: 'Sunset Pulse',
    subtitle: 'Warm crimson & amber sparks',
    cost: 460,
    particleColor: 'red',
    swatchPrimary: '#c2410c',
    swatchSecondary: '#fde047',
  },
];

export const PRE_RUN_BOOSTS: PreRunBoostDef[] = [
  {
    id: 'head_start',
    name: 'Head Start',
    subtitle: 'Rocket launch + shield (5s)',
    cost: 120,
    accent: 'amber',
  },
  {
    id: 'bonus_shield',
    name: 'Start Shield',
    subtitle: 'Begin with active Shield',
    cost: 80,
    accent: 'cyan',
  },
  {
    id: 'double_score',
    name: '2× Score Kickoff',
    subtitle: 'Double score for first 20s',
    cost: 150,
    accent: 'emerald',
  },
];

export interface CosmeticsSaveState {
  unlockedBoards: HoverboardStyleId[];
  selectedBoard: HoverboardStyleId;
  unlockedTrails: TrailStyleId[];
  selectedTrail: TrailStyleId;
  queuedBoosts: PreRunBoostId[];
  onScreenControls: boolean;
}

const COSMETICS_KEY = 'campus_runner_cosmetics_v1';

const DEFAULT_COSMETICS: CosmeticsSaveState = {
  unlockedBoards: ['classic_gold'],
  selectedBoard: 'classic_gold',
  unlockedTrails: ['none'],
  selectedTrail: 'none',
  queuedBoosts: [],
  onScreenControls: false,
};

export function getHoverboardStyle(id: HoverboardStyleId): HoverboardStyleDef {
  return HOVERBOARD_STYLES.find((b) => b.id === id) ?? HOVERBOARD_STYLES[0];
}

export function getTrailStyle(id: TrailStyleId): TrailStyleDef {
  return TRAIL_STYLES.find((t) => t.id === id) ?? TRAIL_STYLES[0];
}

export function loadCosmeticsState(): CosmeticsSaveState {
  try {
    const raw = localStorage.getItem(COSMETICS_KEY);
    if (!raw) return { ...DEFAULT_COSMETICS };
    const parsed = JSON.parse(raw) as Partial<CosmeticsSaveState>;
    const validBoards = new Set(HOVERBOARD_STYLES.map((b) => b.id));
    const validTrails = new Set(TRAIL_STYLES.map((t) => t.id));
    const validBoosts = new Set(PRE_RUN_BOOSTS.map((b) => b.id));

    const unlockedBoards = Array.isArray(parsed.unlockedBoards)
      ? Array.from(new Set(parsed.unlockedBoards.filter((id): id is HoverboardStyleId => validBoards.has(id as HoverboardStyleId))))
      : ['classic_gold' as HoverboardStyleId];
    if (!unlockedBoards.includes('classic_gold')) unlockedBoards.unshift('classic_gold');

    const unlockedTrails = Array.isArray(parsed.unlockedTrails)
      ? Array.from(new Set(parsed.unlockedTrails.filter((id): id is TrailStyleId => validTrails.has(id as TrailStyleId))))
      : ['none' as TrailStyleId];
    if (!unlockedTrails.includes('none')) unlockedTrails.unshift('none');

    const selectedBoard =
      parsed.selectedBoard && unlockedBoards.includes(parsed.selectedBoard)
        ? parsed.selectedBoard
        : 'classic_gold';

    const selectedTrail =
      parsed.selectedTrail && unlockedTrails.includes(parsed.selectedTrail)
        ? parsed.selectedTrail
        : 'none';

    const queuedBoosts = Array.isArray(parsed.queuedBoosts)
      ? Array.from(new Set(parsed.queuedBoosts.filter((id): id is PreRunBoostId => validBoosts.has(id as PreRunBoostId))))
      : [];

    return {
      unlockedBoards,
      selectedBoard,
      unlockedTrails,
      selectedTrail,
      queuedBoosts,
      onScreenControls: Boolean(parsed.onScreenControls),
    };
  } catch {
    return { ...DEFAULT_COSMETICS };
  }
}

export function saveCosmeticsState(state: CosmeticsSaveState): void {
  try {
    localStorage.setItem(COSMETICS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function unlockBossRewardsInCosmetics(): CosmeticsSaveState {
  const prev = loadCosmeticsState();
  const nextBoards = prev.unlockedBoards.includes('crimson_boss')
    ? prev.unlockedBoards
    : [...prev.unlockedBoards, 'crimson_boss' as HoverboardStyleId];
  const nextTrails = prev.unlockedTrails.includes('boss_fire')
    ? prev.unlockedTrails
    : [...prev.unlockedTrails, 'boss_fire' as TrailStyleId];
  const next: CosmeticsSaveState = {
    ...prev,
    unlockedBoards: nextBoards,
    unlockedTrails: nextTrails,
  };
  saveCosmeticsState(next);
  return next;
}
