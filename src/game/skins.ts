export type SkinId =
  | 'default'
  | 'lab_coat'
  | 'sports_kit'
  | 'engineering'
  | 'kente_grad'
  | 'ama'
  | 'kwame'
  | 'efua'
  | 'kofi';

export type SkinCategory = 'character' | 'outfit';

export interface CharacterSkin {
  id: SkinId;
  category: SkinCategory;
  name: string;
  subtitle: string;
  badge?: string;
  cost: number;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const CHARACTER_SKINS: CharacterSkin[] = [
  // ---- Playable Characters ----
  {
    id: 'default',
    category: 'character',
    name: 'Aizer',
    subtitle: 'Main runner · Sage hoodie & curly fade',
    badge: 'Main',
    cost: 0,
    swatchPrimary: '#8fb86d',
    swatchSecondary: '#4e7436',
  },
  {
    id: 'ama',
    category: 'character',
    name: 'Maya',
    subtitle: 'Double afro puffs, varsity jacket & hoops',
    cost: 60,
    swatchPrimary: '#f59e0b',
    swatchSecondary: '#0f766e',
  },
  {
    id: 'kwame',
    category: 'character',
    name: 'Marcus',
    subtitle: 'Cornrows, shades, letterman & headphones',
    cost: 110,
    swatchPrimary: '#b91c1c',
    swatchSecondary: '#f8fafc',
  },
  {
    id: 'efua',
    category: 'character',
    name: 'Zoe',
    subtitle: 'Beaded braids, round glasses & purple hoodie',
    cost: 160,
    swatchPrimary: '#7c3aed',
    swatchSecondary: '#fb7185',
  },
  {
    id: 'kofi',
    category: 'character',
    name: 'Jayden',
    subtitle: 'Bucket hat, sculpted locs & Kente bomber',
    cost: 240,
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#eab308',
  },

  // ---- Aizer Outfits ----
  {
    id: 'lab_coat',
    category: 'outfit',
    name: 'Science Lab Coat',
    subtitle: 'White lab coat & safety goggles',
    cost: 40,
    swatchPrimary: '#f8fafc',
    swatchSecondary: '#0284c7',
  },
  {
    id: 'sports_kit',
    category: 'outfit',
    name: 'Campus Sports Kit',
    subtitle: 'Red & gold jersey, shorts & headband',
    cost: 80,
    swatchPrimary: '#dc2626',
    swatchSecondary: '#facc15',
  },
  {
    id: 'engineering',
    category: 'outfit',
    name: 'Engineering Vest',
    subtitle: 'High-vis safety vest & hard hat',
    cost: 120,
    swatchPrimary: '#f97316',
    swatchSecondary: '#facc15',
  },
  {
    id: 'kente_grad',
    category: 'outfit',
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
