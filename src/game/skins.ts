export type SkinId =
  | 'default'
  | 'lab_coat'
  | 'sports_kit'
  | 'engineering'
  | 'kente_grad'
  | 'ama'
  | 'kwame'
  | 'efua'
  | 'kofi'
  | 'boss_hunter'
  | 'atu_tech'
  | 'ug_legon'
  | 'knust_tek'
  | 'ucc_coastal'
  | 'ashesi_honor'
  | 'upsa_exec';

export type SkinCategory = 'character' | 'outfit';
export type SkinRarity = 'Starter' | 'Rare' | 'Epic' | 'Legendary';

export interface CharacterSkin {
  id: SkinId;
  category: SkinCategory;
  rarity: SkinRarity;
  name: string;
  subtitle: string;
  perkLabel: string;
  scoreMultiplier: number;
  bonusGiftChance?: number;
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
    rarity: 'Starter',
    name: 'Aizer',
    subtitle: 'Main runner · Sage hoodie & curly fade',
    perkLabel: 'Standard run',
    scoreMultiplier: 1.0,
    badge: 'Main',
    cost: 0,
    swatchPrimary: '#8fb86d',
    swatchSecondary: '#4e7436',
  },
  {
    id: 'ama',
    category: 'character',
    rarity: 'Rare',
    name: 'Maya',
    subtitle: 'Double afro puffs, varsity jacket & hoops',
    perkLabel: '+10% score',
    scoreMultiplier: 1.1,
    cost: 450,
    swatchPrimary: '#f59e0b',
    swatchSecondary: '#0f766e',
  },
  {
    id: 'kwame',
    category: 'character',
    rarity: 'Epic',
    name: 'Marcus',
    subtitle: 'Cornrows, shades, letterman & headphones',
    perkLabel: '+20% score',
    scoreMultiplier: 1.2,
    cost: 950,
    swatchPrimary: '#b91c1c',
    swatchSecondary: '#f8fafc',
  },
  {
    id: 'efua',
    category: 'character',
    rarity: 'Epic',
    name: 'Zoe',
    subtitle: 'Beaded braids, round glasses & purple hoodie',
    perkLabel: '+25% score',
    scoreMultiplier: 1.25,
    cost: 1800,
    swatchPrimary: '#7c3aed',
    swatchSecondary: '#fb7185',
  },
  {
    id: 'kofi',
    category: 'character',
    rarity: 'Legendary',
    name: 'Jayden',
    subtitle: 'Bucket hat, sculpted locs & Kente bomber',
    perkLabel: '+35% score · +Gift luck',
    scoreMultiplier: 1.35,
    bonusGiftChance: 0.1,
    cost: 3200,
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#eab308',
  },

  // ---- Aizer Outfits ----
  {
    id: 'lab_coat',
    category: 'outfit',
    rarity: 'Rare',
    name: 'Science Lab Coat',
    subtitle: 'White lab coat & safety goggles',
    perkLabel: '+10% score',
    scoreMultiplier: 1.1,
    cost: 300,
    swatchPrimary: '#f8fafc',
    swatchSecondary: '#0284c7',
  },
  {
    id: 'sports_kit',
    category: 'outfit',
    rarity: 'Epic',
    name: 'Campus Sports Kit',
    subtitle: 'Red & gold jersey, shorts & headband',
    perkLabel: '+15% score',
    scoreMultiplier: 1.15,
    cost: 750,
    swatchPrimary: '#dc2626',
    swatchSecondary: '#facc15',
  },
  {
    id: 'engineering',
    category: 'outfit',
    rarity: 'Epic',
    name: 'Engineering Vest',
    subtitle: 'High-vis safety vest & hard hat',
    perkLabel: '+25% score',
    scoreMultiplier: 1.25,
    cost: 1400,
    swatchPrimary: '#f97316',
    swatchSecondary: '#facc15',
  },
  {
    id: 'kente_grad',
    category: 'outfit',
    rarity: 'Legendary',
    name: 'Graduation Gown',
    subtitle: 'Academic gown, Kente stole & cap',
    perkLabel: '+35% score · +Gift luck',
    scoreMultiplier: 1.35,
    bonusGiftChance: 0.1,
    cost: 2600,
    swatchPrimary: '#18181b',
    swatchSecondary: '#eab308',
  },
  {
    id: 'boss_hunter',
    category: 'outfit',
    rarity: 'Legendary',
    name: 'Dean Slayer Jacket',
    subtitle: 'KO the Lecturer to unlock · Crimson & gold',
    perkLabel: '+40% score · Boss reward',
    scoreMultiplier: 1.4,
    bonusGiftChance: 0.12,
    badge: 'Boss KO',
    cost: 0,
    swatchPrimary: '#991b1b',
    swatchSecondary: '#facc15',
  },
  // ---- Ghana University Outfits ----
  {
    id: 'atu_tech',
    category: 'outfit',
    rarity: 'Rare',
    name: 'ATU Tech Hoodie',
    subtitle: 'Accra Technical · Navy & amber',
    perkLabel: '+20% score',
    scoreMultiplier: 1.2,
    badge: 'ATU',
    cost: 650,
    swatchPrimary: '#172554',
    swatchSecondary: '#f59e0b',
  },
  {
    id: 'ug_legon',
    category: 'outfit',
    rarity: 'Rare',
    name: 'Legon Royal Fit',
    subtitle: 'Univ. of Ghana · Blue & gold',
    perkLabel: '+20% score',
    scoreMultiplier: 1.2,
    badge: 'UG',
    cost: 650,
    swatchPrimary: '#1e3a8a',
    swatchSecondary: '#facc15',
  },
  {
    id: 'knust_tek',
    category: 'outfit',
    rarity: 'Epic',
    name: 'KNUST Tek Kit',
    subtitle: 'Tech Campus · Forest green & gold',
    perkLabel: '+22% score',
    scoreMultiplier: 1.22,
    badge: 'KNUST',
    cost: 750,
    swatchPrimary: '#14532d',
    swatchSecondary: '#facc15',
  },
  {
    id: 'ucc_coastal',
    category: 'outfit',
    rarity: 'Epic',
    name: 'UCC Coastal Kit',
    subtitle: 'Cape Coast · Terracotta & cream',
    perkLabel: '+22% score',
    scoreMultiplier: 1.22,
    badge: 'UCC',
    cost: 750,
    swatchPrimary: '#9a3412',
    swatchSecondary: '#fef08a',
  },
  {
    id: 'ashesi_honor',
    category: 'outfit',
    rarity: 'Epic',
    name: 'Ashesi Honor Fit',
    subtitle: 'Berekuso · Crimson & sandstone',
    perkLabel: '+28% score',
    scoreMultiplier: 1.28,
    badge: 'Ashesi',
    cost: 1100,
    swatchPrimary: '#7f1d1d',
    swatchSecondary: '#fde68a',
  },
  {
    id: 'upsa_exec',
    category: 'outfit',
    rarity: 'Legendary',
    name: 'UPSA Exec Jacket',
    subtitle: 'Madina · Midnight & electric cyan',
    perkLabel: '+30% score · +Gift luck',
    scoreMultiplier: 1.3,
    bonusGiftChance: 0.06,
    badge: 'UPSA',
    cost: 1300,
    swatchPrimary: '#0f172a',
    swatchSecondary: '#38bdf8',
  },
];

export type CharacterId = 'default' | 'ama' | 'kwame' | 'efua' | 'kofi';
export type OutfitId = 'none' | SkinId;

export function isCharacterId(id: string): id is CharacterId {
  return id === 'default' || id === 'ama' || id === 'kwame' || id === 'efua' || id === 'kofi';
}

export function isOutfitId(id: string): id is Exclude<OutfitId, 'none'> {
  return (
    id === 'default' ||
    id === 'ama' ||
    id === 'kwame' ||
    id === 'efua' ||
    id === 'kofi' ||
    id === 'lab_coat' ||
    id === 'sports_kit' ||
    id === 'engineering' ||
    id === 'kente_grad' ||
    id === 'boss_hunter' ||
    id === 'atu_tech' ||
    id === 'ug_legon' ||
    id === 'knust_tek' ||
    id === 'ucc_coastal' ||
    id === 'ashesi_honor' ||
    id === 'upsa_exec'
  );
}

export function isCampusOutfitId(
  id: string,
): id is
  | 'lab_coat'
  | 'sports_kit'
  | 'engineering'
  | 'kente_grad'
  | 'boss_hunter'
  | 'atu_tech'
  | 'ug_legon'
  | 'knust_tek'
  | 'ucc_coastal'
  | 'ashesi_honor'
  | 'upsa_exec' {
  return (
    id === 'lab_coat' ||
    id === 'sports_kit' ||
    id === 'engineering' ||
    id === 'kente_grad' ||
    id === 'boss_hunter' ||
    id === 'atu_tech' ||
    id === 'ug_legon' ||
    id === 'knust_tek' ||
    id === 'ucc_coastal' ||
    id === 'ashesi_honor' ||
    id === 'upsa_exec'
  );
}

export function getSkinById(id: SkinId): CharacterSkin {
  return CHARACTER_SKINS.find((s) => s.id === id) ?? CHARACTER_SKINS[0];
}

export function getCharacterById(id: CharacterId): CharacterSkin {
  return CHARACTER_SKINS.find((s) => s.id === id && s.category === 'character') ?? CHARACTER_SKINS[0];
}

export function getOutfitById(id: OutfitId): CharacterSkin | null {
  if (id === 'none') return null;
  return CHARACTER_SKINS.find((s) => s.id === id) ?? null;
}

export function getOutfitLabel(id: SkinId): string {
  switch (id) {
    case 'default':
      return 'Sage Hoodie';
    case 'ama':
      return 'Varsity Jacket';
    case 'kwame':
      return 'Letterman Fit';
    case 'efua':
      return 'Purple Hoodie';
    case 'kofi':
      return 'Kente Bomber';
    default:
      return getSkinById(id).name;
  }
}

export function getLoadoutScoreMultiplier(characterId: CharacterId, outfitId: OutfitId): number {
  const charMul = getCharacterById(characterId).scoreMultiplier;
  const outfitMul = getOutfitById(outfitId)?.scoreMultiplier ?? 1.0;
  return Math.max(charMul, outfitMul);
}

export function getLoadoutGiftChance(characterId: CharacterId, outfitId: OutfitId): number {
  const charLuck = getCharacterById(characterId).bonusGiftChance ?? 0;
  const outfitLuck = getOutfitById(outfitId)?.bonusGiftChance ?? 0;
  return Math.max(charLuck, outfitLuck);
}

const SKIN_STORAGE_KEY = 'campus_runner_skins_v1';
const LOADOUT_STORAGE_KEY = 'campus_runner_loadout_v1';

export interface LoadoutState {
  characterId: CharacterId;
  outfitId: OutfitId;
}

export interface SkinSaveState {
  bankedCoins: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
}

export function loadLoadoutState(unlockedSkins: SkinId[], fallbackLegacy?: SkinId): LoadoutState {
  const has = (id: SkinId) => unlockedSkins.includes(id);
  try {
    const raw = localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoadoutState>;
      const charId: CharacterId =
        parsed.characterId && isCharacterId(parsed.characterId) && has(parsed.characterId)
          ? parsed.characterId
          : 'default';
      const outfitId: OutfitId =
        parsed.outfitId === 'none'
          ? 'none'
          : parsed.outfitId && isOutfitId(parsed.outfitId) && has(parsed.outfitId)
            ? parsed.outfitId
            : 'none';
      return { characterId: charId, outfitId };
    }
  } catch {
    // fall back to legacy single selection
  }
  if (fallbackLegacy && isCampusOutfitId(fallbackLegacy) && has(fallbackLegacy)) {
    return { characterId: 'default', outfitId: fallbackLegacy };
  }
  if (fallbackLegacy && isCharacterId(fallbackLegacy) && has(fallbackLegacy)) {
    return { characterId: fallbackLegacy, outfitId: 'none' };
  }
  return { characterId: 'default', outfitId: 'none' };
}

export function saveLoadoutState(loadout: LoadoutState): void {
  try {
    localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(loadout));
  } catch {
    // ignore storage errors
  }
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
