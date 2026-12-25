import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CHARACTER_SKINS, SkinId } from './skins';

const LEADERBOARD_COLLECTION = 'leaderboard';
const VALID_SKIN_IDS = new Set<SkinId>(CHARACTER_SKINS.map((s) => s.id));
const MAX_SCORE = 10_000_000;
const MAX_DISPLAY_NAME_LEN = 60;
const MAX_PHOTO_URL_LEN = 300;

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL: string;
  bestScore: number;
  selectedSkin: SkinId;
}

function clampScore(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(MAX_SCORE, Math.floor(raw)));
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

function sanitizeSkin(raw: unknown): SkinId {
  if (typeof raw === 'string' && VALID_SKIN_IDS.has(raw as SkinId)) {
    return raw as SkinId;
  }
  return 'default';
}

export async function fetchGlobalLeaderboard(maxRows = 25): Promise<LeaderboardEntry[]> {
  const safeLimit = Math.max(1, Math.min(25, Math.floor(maxRows)));
  try {
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('bestScore', '>=', 0),
      orderBy('bestScore', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      entries.push({
        uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
        displayName: sanitizeDisplayName(data.displayName),
        photoURL: sanitizePhotoURL(data.photoURL),
        bestScore: clampScore(Number(data.bestScore) || 0),
        selectedSkin: sanitizeSkin(data.selectedSkin),
      });
    });
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
  }
}

export function subscribeGlobalLeaderboard(
  maxRows: number,
  onData: (entries: LeaderboardEntry[]) => void,
  onError: (err: unknown) => void,
): () => void {
  const safeLimit = Math.max(1, Math.min(25, Math.floor(maxRows)));
  const q = query(
    collection(db, LEADERBOARD_COLLECTION),
    where('bestScore', '>=', 0),
    orderBy('bestScore', 'desc'),
    limit(safeLimit),
  );
  return onSnapshot(
    q,
    (snap) => {
      const entries: LeaderboardEntry[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        entries.push({
          uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
          displayName: sanitizeDisplayName(data.displayName),
          photoURL: sanitizePhotoURL(data.photoURL),
          bestScore: clampScore(Number(data.bestScore) || 0),
          selectedSkin: sanitizeSkin(data.selectedSkin),
        });
      });
      onData(entries);
    },
    (error) => {
      onError(error);
    },
  );
}

export function subscribeGlobalLeader(
  onData: (leader: LeaderboardEntry | null) => void,
  onError?: (err: unknown) => void,
): () => void {
  const q = query(
    collection(db, LEADERBOARD_COLLECTION),
    where('bestScore', '>=', 0),
    orderBy('bestScore', 'desc'),
    limit(1),
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(null);
        return;
      }
      const docSnap = snap.docs[0];
      const data = docSnap.data();
      onData({
        uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
        displayName: sanitizeDisplayName(data.displayName),
        photoURL: sanitizePhotoURL(data.photoURL),
        bestScore: clampScore(Number(data.bestScore) || 0),
        selectedSkin: sanitizeSkin(data.selectedSkin),
      });
    },
    (error) => {
      onError?.(error);
    },
  );
}

export async function publishLeaderboardScore(
  user: User,
  bestScore: number,
  selectedSkin: SkinId,
): Promise<void> {
  const safeScore = clampScore(bestScore);
  if (safeScore <= 0) return;

  const path = `${LEADERBOARD_COLLECTION}/${user.uid}`;
  const ref = doc(db, LEADERBOARD_COLLECTION, user.uid);
  const displayName = sanitizeDisplayName(user.displayName);
  const photoURL = sanitizePhotoURL(user.photoURL);
  const cleanSkin = sanitizeSkin(selectedSkin);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    const prevScore = clampScore(Number(existingSnap.data().bestScore) || 0);
    const nextScore = Math.max(prevScore, safeScore);
    const prevSkin = sanitizeSkin(existingSnap.data().selectedSkin);
    const prevName = existingSnap.data().displayName;
    const prevPhoto = existingSnap.data().photoURL;

    // Skip no-op writes to save Firestore quota
    if (
      nextScore === prevScore &&
      cleanSkin === prevSkin &&
      displayName === prevName &&
      photoURL === prevPhoto
    ) {
      return;
    }

    try {
      await updateDoc(ref, {
        displayName,
        photoURL,
        bestScore: nextScore,
        selectedSkin: cleanSkin,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      photoURL,
      bestScore: safeScore,
      selectedSkin: cleanSkin,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
