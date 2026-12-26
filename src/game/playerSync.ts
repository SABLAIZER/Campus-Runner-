import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CHARACTER_SKINS, loadSkinSaveState, SkinId } from './skins';

import {
  sanitizePowerUpStash,
  sanitizeStreakDate,
  sanitizeStreakDay,
} from './loginStreak';
import type { PowerUpKind } from './CampusRunnerEngine';

const PLAYERS_COLLECTION = 'players';
const VALID_SKIN_IDS = new Set<SkinId>(CHARACTER_SKINS.map((s) => s.id));
const MAX_DISPLAY_NAME_LEN = 60;
const MAX_PHOTO_URL_LEN = 300;
const MAX_SCORE = 10_000_000;
const MAX_COINS = 10_000_000;
const MAX_RUNS = 1_000_000;
const BEST_SCORE_KEY = 'campus_runner_best_score_v1';

export interface PlayerProgress {
  bestScore: number;
  bankedCoins: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  runsPlayed: number;
  loginStreakDay?: number;
  lastLoginRewardDate?: string | null;
  streakPowerUps?: PowerUpKind[];
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().slice(0, MAX_DISPLAY_NAME_LEN);
  return cleaned.length > 0 ? cleaned : 'Student Runner';
}

function sanitizePhotoURL(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed.length > MAX_PHOTO_URL_LEN) return '';
  return /^https:\/\/.*$/.test(trimmed) ? trimmed : '';
}

function sanitizeSkinList(raw: unknown): SkinId[] {
  const result: SkinId[] = ['default'];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (
        typeof item === 'string' &&
        VALID_SKIN_IDS.has(item as SkinId) &&
        !result.includes(item as SkinId) &&
        result.length < CHARACTER_SKINS.length
      ) {
        result.push(item as SkinId);
      }
    }
  }
  return result;
}

function sanitizeSelectedSkin(raw: unknown, unlocked: SkinId[]): SkinId {
  if (typeof raw === 'string' && unlocked.includes(raw as SkinId)) {
    return raw as SkinId;
  }
  return 'default';
}

function readLocalBestScore(): number {
  try {
    const saved = localStorage.getItem(BEST_SCORE_KEY);
    return saved ? clampInt(parseInt(saved, 10), 0, MAX_SCORE) : 0;
  } catch {
    return 0;
  }
}

export async function loadOrCreatePlayerProfile(user: User): Promise<PlayerProgress> {
  const path = `${PLAYERS_COLLECTION}/${user.uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, user.uid);
  const displayName = sanitizeDisplayName(user.displayName);
  const photoURL = sanitizePhotoURL(user.photoURL);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data();
    const unlockedSkins = sanitizeSkinList(data.unlockedSkins);
    const selectedSkin = sanitizeSelectedSkin(data.selectedSkin, unlockedSkins);
    const bestScore = clampInt(Number(data.bestScore) || 0, 0, MAX_SCORE);
    const bankedCoins = clampInt(Number(data.bankedCoins) || 0, 0, MAX_COINS);
    const runsPlayed = clampInt(Number(data.runsPlayed) || 0, 0, MAX_RUNS);
    const loginStreakDay = sanitizeStreakDay(data.loginStreakDay);
    const lastLoginRewardDate = sanitizeStreakDate(data.lastLoginRewardDate);
    const streakPowerUps = sanitizePowerUpStash(data.streakPowerUps);

    // Sync display name/photo only when changed to avoid unnecessary writes
    if (data.displayName !== displayName || data.photoURL !== photoURL) {
      try {
        await updateDoc(ref, {
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    return {
      bestScore,
      bankedCoins,
      unlockedSkins,
      selectedSkin,
      runsPlayed,
      loginStreakDay,
      lastLoginRewardDate,
      streakPowerUps,
    };
  }

  // First-time sign-in: seed with any existing local progress so player keeps their work
  const localSkins = loadSkinSaveState();
  const unlockedSkins = sanitizeSkinList(localSkins.unlockedSkins);
  const selectedSkin = sanitizeSelectedSkin(localSkins.selectedSkin, unlockedSkins);
  const bestScore = readLocalBestScore();
  const bankedCoins = clampInt(localSkins.bankedCoins, 0, MAX_COINS);

  const initialPayload = {
    uid: user.uid,
    displayName,
    photoURL,
    bestScore,
    bankedCoins,
    unlockedSkins,
    selectedSkin,
    runsPlayed: 0,
    loginStreakDay: 0,
    lastLoginRewardDate: '',
    streakPowerUps: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, initialPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    bestScore,
    bankedCoins,
    unlockedSkins,
    selectedSkin,
    runsPlayed: 0,
    loginStreakDay: 0,
    lastLoginRewardDate: null,
    streakPowerUps: [],
  };
}

export async function saveRunFinishedToCloud(
  uid: string,
  bestScore: number,
  bankedCoins: number,
): Promise<void> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, uid);
  try {
    await updateDoc(ref, {
      bestScore: clampInt(bestScore, 0, MAX_SCORE),
      bankedCoins: clampInt(bankedCoins, 0, MAX_COINS),
      runsPlayed: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveSkinStateToCloud(
  uid: string,
  bankedCoins: number,
  unlockedSkins: SkinId[],
  selectedSkin: SkinId,
): Promise<void> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, uid);
  const cleanUnlocked = sanitizeSkinList(unlockedSkins);
  const cleanSelected = sanitizeSelectedSkin(selectedSkin, cleanUnlocked);

  try {
    await updateDoc(ref, {
      bankedCoins: clampInt(bankedCoins, 0, MAX_COINS),
      unlockedSkins: cleanUnlocked,
      selectedSkin: cleanSelected,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveLoginStreakClaimToCloud(
  uid: string,
  bankedCoins: number,
  streakDay: number,
  claimDate: string,
  powerUpStash: PowerUpKind[],
): Promise<void> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, uid);
  const cleanDate = sanitizeStreakDate(claimDate);
  if (!cleanDate) return;

  try {
    await updateDoc(ref, {
      bankedCoins: clampInt(bankedCoins, 0, MAX_COINS),
      loginStreakDay: clampInt(streakDay, 1, 7),
      lastLoginRewardDate: cleanDate,
      streakPowerUps: sanitizePowerUpStash(powerUpStash),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStreakPowerUpStashToCloud(
  uid: string,
  powerUpStash: PowerUpKind[],
): Promise<void> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, uid);
  try {
    await updateDoc(ref, {
      streakPowerUps: sanitizePowerUpStash(powerUpStash),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
