export type SkinId =
  | 'default'
  | 'lab_coat'
  | 'sports_kit'
  | 'engineering'
  | 'kente_grad';

export interface CharacterSkin {
  id: SkinId;
  name: string;
  subtitle: string;
  cost: number;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const CHARACTER_SKINS: CharacterSkin[] = [
  {
    id: 'default',
    name: 'Sage Hoodie',
    subtitle: 'Signature hoodie & joggers',
    cost: 0,
    swatchPrimary: '#8fb86d',
    swatchSecondary: '#4e7436',
  },
  {
    id: 'lab_coat',
    name: 'Science Lab Coat',
    subtitle: 'White lab coat & safety goggles',
    cost: 40,
    swatchPrimary: '#f8fafc',
    swatchSecondary: '#0284c7',
  },
  {
    id: 'sports_kit',
    name: 'Campus Sports Kit',
    subtitle: 'Red & gold jersey, shorts & headband',
    cost: 80,
    swatchPrimary: '#dc2626',
    swatchSecondary: '#facc15',
  },
  {
    id: 'engineering',
    name: 'Engineering Vest',
    subtitle: 'High-vis safety vest & hard hat',
    cost: 120,
    swatchPrimary: '#f97316',
    swatchSecondary: '#facc15',
  },
  {
    id: 'kente_grad',
    name: 'Graduation Gown',
    subtitle: 'Academic gown, Kente stole & cap',
    cost: 180,
    swatchPrimary: '#18181b',
    swatchSecondary: '#eab308',
  },
];

const SKIN_STORAGE_KEY = 'campus_runner_skins_v1';

export interface SkinSaveState {
  bankedCoins: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
}

export function loadSkinSaveState(): SkinSaveState {
  const fallback: SkinSaveState = {
    bankedCoins: 0,
    unlockedSkins: ['default'],
    selectedSkin: 'default',
  };
  try {
    const raw = localStorage.getItem(SKIN_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SkinSaveState>;
    const validIds = new Set(CHARACTER_SKINS.map((s) => s.id));
    const unlocked = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter((id): id is SkinId => validIds.has(id as SkinId))
      : ['default' as SkinId];
    if (!unlocked.includes('default')) unlocked.unshift('default');

    const selected =
      parsed.selectedSkin && unlocked.includes(parsed.selectedSkin)
        ? parsed.selectedSkin
        : 'default';

    return {
      bankedCoins: Math.max(0, Math.floor(Number(parsed.bankedCoins) || 0)),
      unlockedSkins: unlocked,
      selectedSkin: selected,
    };
  } catch {
    return fallback;
  }
}

export function saveSkinSaveState(state: SkinSaveState): void {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
