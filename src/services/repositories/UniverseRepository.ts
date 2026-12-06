import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { WORLD_DEFINITIONS } from '../../data/worlds';
import type {
  QualityTier,
  UserPreferences,
  UserProfileRecord,
  WorldId,
  WorldProgressRecord,
} from '../../types/universe';
import { db, handleFirestoreError, OperationType } from '../firebase/firebaseClient';

const STORAGE_PROGRESS_KEY = 'aethelon.universe.progress.v1';
const STORAGE_PREFS_KEY = 'aethelon.universe.preferences.v1';

export function createEmptyProgressMap(): Record<WorldId, WorldProgressRecord> {
  const map = {} as Record<WorldId, WorldProgressRecord>;
  for (const w of WORLD_DEFINITIONS) {
    map[w.id] = {
      worldId: w.id,
      discoveredIds: [],
      activatedEventIds: [],
      completedChapterIds: [],
      visited: false,
      updatedAt: 0,
    };
  }
  return map;
}

export function createDefaultPreferences(): UserPreferences {
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    quality: 'balanced',
    masterVolume: 0.72,
    musicVolume: 0.65,
    ambientVolume: 0.75,
    effectsVolume: 0.8,
    muted: false,
    reducedMotion: prefersReduced,
    updatedAt: 0,
  };
}

function clampUnit(n: unknown, fallback: number): number {
  if (typeof n !== 'number' || Number.isNaN(n)) return fallback;
  return Math.min(1, Math.max(0, n));
}

function sanitizeIdArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const clean: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item) && !clean.includes(item)) {
      clean.push(item);
      if (clean.length >= maxLen) break;
    }
  }
  return clean;
}

export function loadLocalProgress(): Record<WorldId, WorldProgressRecord> {
  const base = createEmptyProgressMap();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, Partial<WorldProgressRecord>>;
    for (const w of WORLD_DEFINITIONS) {
      const entry = parsed[w.id];
      if (!entry) continue;
      base[w.id] = {
        worldId: w.id,
        discoveredIds: sanitizeIdArray(entry.discoveredIds, 25),
        activatedEventIds: sanitizeIdArray(entry.activatedEventIds, 10),
        completedChapterIds: sanitizeIdArray(entry.completedChapterIds, 10),
        visited: Boolean(entry.visited),
        updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : 0,
      };
    }
  } catch {
    // Ignore corrupted local storage
  }
  return base;
}

export function saveLocalProgress(progress: Record<WorldId, WorldProgressRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPreferences(): UserPreferences {
  const defaults = createDefaultPreferences();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<UserPreferences>;
    const quality: QualityTier =
      p.quality === 'low' || p.quality === 'balanced' || p.quality === 'high'
        ? p.quality
        : defaults.quality;
    return {
      quality,
      masterVolume: clampUnit(p.masterVolume, defaults.masterVolume),
      musicVolume: clampUnit(p.musicVolume, defaults.musicVolume),
      ambientVolume: clampUnit(p.ambientVolume, defaults.ambientVolume),
      effectsVolume: clampUnit(p.effectsVolume, defaults.effectsVolume),
      muted: typeof p.muted === 'boolean' ? p.muted : defaults.muted,
      reducedMotion: typeof p.reducedMotion === 'boolean' ? p.reducedMotion : defaults.reducedMotion,
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : 0,
    };
  } catch {
    return defaults;
  }
}

export function saveLocalPreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}

export function mergeProgressMaps(
  localMap: Record<WorldId, WorldProgressRecord>,
  remoteMap: Record<WorldId, WorldProgressRecord>,
): Record<WorldId, WorldProgressRecord> {
  const merged = createEmptyProgressMap();
  for (const w of WORLD_DEFINITIONS) {
    const l = localMap[w.id];
    const r = remoteMap[w.id];
    merged[w.id] = {
      worldId: w.id,
      discoveredIds: Array.from(new Set([...r.discoveredIds, ...l.discoveredIds])).slice(0, 25),
      activatedEventIds: Array.from(new Set([...r.activatedEventIds, ...l.activatedEventIds])).slice(
        0,
        10,
      ),
      completedChapterIds: Array.from(
        new Set([...r.completedChapterIds, ...l.completedChapterIds]),
      ).slice(0, 10),
      visited: Boolean(l.visited || r.visited),
      updatedAt: Math.max(l.updatedAt, r.updatedAt),
    };
  }
  return merged;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return 0;
}

export async function ensureFirestoreUserRoot(user: UserProfileRecord): Promise<UserProfileRecord> {
  if (!db) return user;
  const profilePath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  try {
    const profileRef = doc(db, 'users', user.uid);
    const snap = await getDoc(profileRef);
    const safeDisplayName = (user.displayName || 'Explorer').trim().slice(0, 80) || 'Explorer';

    if (!snap.exists()) {
      const batch = writeBatch(db);
      batch.set(profileRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        favoriteWorldIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (user.email) {
        const privRef = doc(db, 'users', user.uid, 'private', 'info');
        batch.set(privRef, {
          uid: user.uid,
          email: user.email.slice(0, 254),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      return { ...user, displayName: safeDisplayName, favoriteWorldIds: [] };
    }

    const data = snap.data();
    return {
      ...user,
      displayName: typeof data.displayName === 'string' ? data.displayName : safeDisplayName,
      favoriteWorldIds: sanitizeIdArray(data.favoriteWorldIds, 10) as WorldId[],
      updatedAt: timestampToMs(data.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${profilePath} | ${privatePath}`);
  }
}

export async function saveProfileFavoritesToFirestore(
  uid: string,
  displayName: string,
  favoriteWorldIds: WorldId[],
): Promise<void> {
  if (!db) return;
  const path = `users/${uid}`;
  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        displayName: (displayName || 'Explorer').trim().slice(0, 80) || 'Explorer',
        favoriteWorldIds: sanitizeIdArray(favoriteWorldIds, 10),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function loadProgressFromFirestore(
  uid: string,
): Promise<Record<WorldId, WorldProgressRecord>> {
  const result = createEmptyProgressMap();
  if (!db) return result;
  const colPath = `users/${uid}/progress`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'progress'));
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const wid = d.worldId as WorldId;
      if (wid in result) {
        result[wid] = {
          worldId: wid,
          discoveredIds: sanitizeIdArray(d.discoveredIds, 25),
          activatedEventIds: sanitizeIdArray(d.activatedEventIds, 10),
          completedChapterIds: sanitizeIdArray(d.completedChapterIds, 10),
          visited: Boolean(d.visited),
          updatedAt: timestampToMs(d.updatedAt),
        };
      }
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveWorldProgressToFirestore(
  uid: string,
  record: WorldProgressRecord,
): Promise<void> {
  if (!db) return;
  const docPath = `users/${uid}/progress/${record.worldId}`;
  try {
    const ref = doc(db, 'users', uid, 'progress', record.worldId);
    const existingSnap = await getDoc(ref);
    const payload = {
      userId: uid,
      worldId: record.worldId,
      discoveredIds: sanitizeIdArray(record.discoveredIds, 25),
      activatedEventIds: sanitizeIdArray(record.activatedEventIds, 10),
      completedChapterIds: sanitizeIdArray(record.completedChapterIds, 10),
      visited: Boolean(record.visited),
      updatedAt: serverTimestamp(),
    };
    if (!existingSnap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await setDoc(ref, payload, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function loadPreferencesFromFirestore(uid: string): Promise<UserPreferences | null> {
  if (!db) return null;
  const docPath = `users/${uid}/settings/preferences`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    if (!snap.exists()) return null;
    const d = snap.data();
    const defaults = createDefaultPreferences();
    return {
      quality:
        d.quality === 'low' || d.quality === 'balanced' || d.quality === 'high'
          ? d.quality
          : defaults.quality,
      masterVolume: clampUnit(d.masterVolume, defaults.masterVolume),
      musicVolume: clampUnit(d.musicVolume, defaults.musicVolume),
      ambientVolume: clampUnit(d.ambientVolume, defaults.ambientVolume),
      effectsVolume: clampUnit(d.effectsVolume, defaults.effectsVolume),
      muted: typeof d.muted === 'boolean' ? d.muted : defaults.muted,
      reducedMotion: typeof d.reducedMotion === 'boolean' ? d.reducedMotion : defaults.reducedMotion,
      updatedAt: timestampToMs(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

export async function savePreferencesToFirestore(
  uid: string,
  prefs: UserPreferences,
): Promise<void> {
  if (!db) return;
  const docPath = `users/${uid}/settings/preferences`;
  try {
    const ref = doc(db, 'users', uid, 'settings', 'preferences');
    const existingSnap = await getDoc(ref);
    const payload = {
      userId: uid,
      quality: prefs.quality,
      masterVolume: clampUnit(prefs.masterVolume, 0.7),
      musicVolume: clampUnit(prefs.musicVolume, 0.65),
      ambientVolume: clampUnit(prefs.ambientVolume, 0.75),
      effectsVolume: clampUnit(prefs.effectsVolume, 0.8),
      muted: Boolean(prefs.muted),
      reducedMotion: Boolean(prefs.reducedMotion),
      updatedAt: serverTimestamp(),
    };
    if (!existingSnap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await setDoc(ref, payload, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}
