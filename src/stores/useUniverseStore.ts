import { create } from 'zustand';
import { WORLD_DEFINITIONS, WORLD_MAP } from '../data/worlds';
import { audioEngine } from '../services/audio/AudioEngine';
import { signInWithGoogleAccount, signOutAccount, subscribeAuthState } from '../services/auth/AuthService';
import { isFirebaseConfigured } from '../services/firebase/firebaseClient';
import {
  ensureFirestoreUserRoot,
  loadLocalPreferences,
  loadLocalProgress,
  loadPreferencesFromFirestore,
  loadProgressFromFirestore,
  mergeProgressMaps,
  saveLocalPreferences,
  saveLocalProgress,
  savePreferencesToFirestore,
  saveProfileFavoritesToFirestore,
  saveWorldProgressToFirestore,
} from '../services/repositories/UniverseRepository';
import type {
  InteractiveEntitySpec,
  QualityTier,
  SceneId,
  UserPreferences,
  UserProfileRecord,
  WorldId,
  WorldProgressRecord,
} from '../types/universe';

export type ActiveModalType = null | 'worlds' | 'journal' | 'settings' | 'account';
export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline-fallback';

interface UniverseState {
  hasEnteredUniverse: boolean;
  activeScene: SceneId;
  isLoadingWorld: boolean;
  worldLoadError: string | null;
  contextLost: boolean;
  introPlaying: boolean;
  hudCollapsed: boolean;

  nearbyEntity: InteractiveEntitySpec | null;
  inspectedEntity: InteractiveEntitySpec | null;
  selectedPortalWorldId: WorldId | null;
  activeModal: ActiveModalType;
  toastMessage: string | null;

  progressByWorld: Record<WorldId, WorldProgressRecord>;
  preferences: UserPreferences;

  user: UserProfileRecord | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  syncStatus: SyncStatus;

  initPersistence: () => () => void;
  enterUniverse: (initialScene?: SceneId) => void;
  navigateToScene: (sceneId: SceneId) => void;
  setWorldLoaded: (sceneId: SceneId) => void;
  setWorldLoadError: (msg: string | null) => void;
  setContextLost: (lost: boolean) => void;
  setIntroPlaying: (playing: boolean) => void;
  setHudCollapsed: (collapsed: boolean) => void;
  setNearbyEntity: (entity: InteractiveEntitySpec | null) => void;
  inspectEntity: (entity: InteractiveEntitySpec | null) => void;
  setSelectedPortalWorldId: (worldId: WorldId | null) => void;
  setActiveModal: (modal: ActiveModalType) => void;
  showToast: (msg: string) => void;

  recordDiscovery: (entity: InteractiveEntitySpec) => void;
  recordEventActivation: (worldId: WorldId, eventId: string) => void;
  toggleFavoriteWorld: (worldId: WorldId) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetLocalProgress: () => void;

  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

let toastTimer: number | null = null;

function getInitialSceneFromUrl(): SceneId {
  if (typeof window === 'undefined') return 'hub';
  const param = new URLSearchParams(window.location.search).get('world');
  if (param && param in WORLD_MAP) return param as WorldId;
  return 'hub';
}

export const useUniverseStore = create<UniverseState>((set, get) => ({
  hasEnteredUniverse: false,
  activeScene: getInitialSceneFromUrl(),
  isLoadingWorld: false,
  worldLoadError: null,
  contextLost: false,
  introPlaying: false,
  hudCollapsed: false,

  nearbyEntity: null,
  inspectedEntity: null,
  selectedPortalWorldId: null,
  activeModal: null,
  toastMessage: null,

  progressByWorld: loadLocalProgress(),
  preferences: loadLocalPreferences(),

  user: null,
  authReady: false,
  authLoading: false,
  authError: null,
  syncStatus: isFirebaseConfigured ? 'local' : 'offline-fallback',

  initPersistence: () => {
    const initialPrefs = loadLocalPreferences();
    audioEngine.updatePreferences(initialPrefs);

    const unsubAuth = subscribeAuthState((authUser) => {
      if (!authUser) {
        set({
          user: null,
          authReady: true,
          syncStatus: isFirebaseConfigured ? 'local' : 'offline-fallback',
        });
        return;
      }

      if (!authUser.emailVerified) {
        set({
          user: authUser,
          authReady: true,
          syncStatus: 'local',
        });
        return;
      }

      set({ user: authUser, authReady: true, syncStatus: 'syncing' });

      void (async () => {
        try {
          const syncedProfile = await ensureFirestoreUserRoot(authUser);
          const remoteProgress = await loadProgressFromFirestore(authUser.uid);
          const localProgress = get().progressByWorld;
          const merged = mergeProgressMaps(localProgress, remoteProgress);
          saveLocalProgress(merged);

          // Push any newer local world records back to Firestore
          for (const w of WORLD_DEFINITIONS) {
            const loc = localProgress[w.id];
            const rem = remoteProgress[w.id];
            if (loc.visited && (loc.updatedAt > rem.updatedAt || !rem.visited)) {
              await saveWorldProgressToFirestore(authUser.uid, merged[w.id]);
            }
          }

          const remotePrefs = await loadPreferencesFromFirestore(authUser.uid);
          const localPrefs = get().preferences;
          let resolvedPrefs = localPrefs;
          if (remotePrefs && remotePrefs.updatedAt >= localPrefs.updatedAt) {
            resolvedPrefs = remotePrefs;
            saveLocalPreferences(remotePrefs);
            audioEngine.updatePreferences(remotePrefs);
          } else {
            await savePreferencesToFirestore(authUser.uid, localPrefs);
          }

          set({
            user: syncedProfile,
            progressByWorld: merged,
            preferences: resolvedPrefs,
            syncStatus: 'synced',
          });
        } catch (err) {
          console.error('Cloud sync failed, preserving local progress:', err);
          set({ syncStatus: 'offline-fallback' });
        }
      })();
    });

    return () => {
      unsubAuth();
    };
  },

  enterUniverse: (initialScene) => {
    audioEngine.unlock();
    const target = initialScene ?? get().activeScene;
    audioEngine.setSceneSoundscape(target);
    set({
      hasEnteredUniverse: true,
      activeScene: target,
      isLoadingWorld: true,
      worldLoadError: null,
    });
  },

  navigateToScene: (sceneId) => {
    audioEngine.unlock();
    audioEngine.playPortalTransition();
    audioEngine.setSceneSoundscape(sceneId);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (sceneId === 'hub') {
        url.searchParams.delete('world');
      } else {
        url.searchParams.set('world', sceneId);
      }
      window.history.replaceState({}, '', url.toString());
    }

    if (sceneId !== 'hub') {
      const prev = get().progressByWorld[sceneId];
      if (!prev.visited) {
        const updatedRecord: WorldProgressRecord = {
          ...prev,
          visited: true,
          updatedAt: Date.now(),
        };
        const nextMap = { ...get().progressByWorld, [sceneId]: updatedRecord };
        saveLocalProgress(nextMap);
        set({ progressByWorld: nextMap });

        const u = get().user;
        if (u && u.emailVerified) {
          void saveWorldProgressToFirestore(u.uid, updatedRecord).catch(() => {});
        }
      }
    }

    set({
      hasEnteredUniverse: true,
      activeScene: sceneId,
      isLoadingWorld: true,
      worldLoadError: null,
      inspectedEntity: null,
      nearbyEntity: null,
      selectedPortalWorldId: null,
      activeModal: null,
    });
  },

  setWorldLoaded: (sceneId) => {
    if (sceneId !== 'hub') {
      const w = WORLD_MAP[sceneId];
      document.title = `${w.title} — Aethelon Film Universe`;
    } else {
      document.title = 'Aethelon — Interactive Film Universe';
    }
    set({ isLoadingWorld: false, worldLoadError: null });
  },

  setWorldLoadError: (msg) => set({ worldLoadError: msg, isLoadingWorld: false }),
  setContextLost: (lost) => set({ contextLost: lost }),
  setIntroPlaying: (playing) => set({ introPlaying: playing }),
  setHudCollapsed: (collapsed) => set({ hudCollapsed: collapsed }),
  setNearbyEntity: (entity) => set({ nearbyEntity: entity }),

  inspectEntity: (entity) => {
    if (!entity) {
      set({ inspectedEntity: null });
      return;
    }

    if (entity.kind === 'portal' && entity.targetWorldId) {
      audioEngine.playInteractChime();
      set({ selectedPortalWorldId: entity.targetWorldId, inspectedEntity: null });
      return;
    }

    audioEngine.playInteractChime();
    get().recordDiscovery(entity);
    if (entity.eventId && entity.worldId !== 'hub') {
      get().recordEventActivation(entity.worldId, entity.eventId);
      audioEngine.playEventSwell();
    }
    set({ inspectedEntity: entity });
  },

  setSelectedPortalWorldId: (worldId) => set({ selectedPortalWorldId: worldId }),
  setActiveModal: (modal) => set({ activeModal: modal }),

  showToast: (msg) => {
    if (toastTimer) window.clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
    }, 3600);
  },

  recordDiscovery: (entity) => {
    if (entity.worldId === 'hub') return;
    const worldId = entity.worldId;
    const current = get().progressByWorld[worldId];
    const hasEntity = current.discoveredIds.includes(entity.id);
    const hasChapter =
      !entity.storyChapterId || current.completedChapterIds.includes(entity.storyChapterId);

    if (hasEntity && hasChapter && current.visited) return;

    const nextRecord: WorldProgressRecord = {
      ...current,
      visited: true,
      discoveredIds: hasEntity
        ? current.discoveredIds
        : [...current.discoveredIds, entity.id].slice(0, 25),
      completedChapterIds:
        entity.storyChapterId && !hasChapter
          ? [...current.completedChapterIds, entity.storyChapterId].slice(0, 10)
          : current.completedChapterIds,
      updatedAt: Date.now(),
    };

    const nextMap = { ...get().progressByWorld, [worldId]: nextRecord };
    saveLocalProgress(nextMap);
    set({ progressByWorld: nextMap });

    if (!hasEntity) {
      get().showToast(`Discovered: ${entity.title}`);
    }

    const u = get().user;
    if (u && u.emailVerified) {
      void saveWorldProgressToFirestore(u.uid, nextRecord).catch(() => {});
    }
  },

  recordEventActivation: (worldId, eventId) => {
    const current = get().progressByWorld[worldId];
    if (current.activatedEventIds.includes(eventId)) return;

    const nextRecord: WorldProgressRecord = {
      ...current,
      visited: true,
      activatedEventIds: [...current.activatedEventIds, eventId].slice(0, 10),
      updatedAt: Date.now(),
    };
    const nextMap = { ...get().progressByWorld, [worldId]: nextRecord };
    saveLocalProgress(nextMap);
    set({ progressByWorld: nextMap });

    const u = get().user;
    if (u && u.emailVerified) {
      void saveWorldProgressToFirestore(u.uid, nextRecord).catch(() => {});
    }
  },

  toggleFavoriteWorld: (worldId) => {
    const u = get().user;
    if (!u) {
      get().showToast('Sign in with Google to save favorites across devices.');
      return;
    }
    const exists = u.favoriteWorldIds.includes(worldId);
    const nextFavs = exists
      ? u.favoriteWorldIds.filter((id) => id !== worldId)
      : [...u.favoriteWorldIds, worldId].slice(0, 10);

    const nextUser: UserProfileRecord = { ...u, favoriteWorldIds: nextFavs, updatedAt: Date.now() };
    set({ user: nextUser });
    if (u.emailVerified) {
      void saveProfileFavoritesToFirestore(u.uid, u.displayName, nextFavs).catch(() => {});
    }
  },

  updatePreferences: (patch) => {
    const next: UserPreferences = {
      ...get().preferences,
      ...patch,
      updatedAt: Date.now(),
    };
    saveLocalPreferences(next);
    audioEngine.updatePreferences(next);
    set({ preferences: next });

    const u = get().user;
    if (u && u.emailVerified) {
      void savePreferencesToFirestore(u.uid, next).catch(() => {});
    }
  },

  resetLocalProgress: () => {
    const empty = {} as Record<WorldId, WorldProgressRecord>;
    for (const w of WORLD_DEFINITIONS) {
      empty[w.id] = {
        worldId: w.id,
        discoveredIds: [],
        activatedEventIds: [],
        completedChapterIds: [],
        visited: false,
        updatedAt: Date.now(),
      };
    }
    saveLocalProgress(empty);
    set({ progressByWorld: empty });
    get().showToast('Local exploration progress cleared.');
  },

  signInGoogle: async () => {
    set({ authLoading: true, authError: null });
    try {
      const u = await signInWithGoogleAccount();
      set({ user: u, authLoading: false, authError: null });
      get().showToast(`Signed in as ${u.displayName}`);
    } catch (err) {
      set({
        authLoading: false,
        authError: err instanceof Error ? err.message : 'Unable to sign in.',
      });
    }
  },

  signOutUser: async () => {
    await signOutAccount();
    set({ user: null, syncStatus: isFirebaseConfigured ? 'local' : 'offline-fallback' });
    get().showToast('Signed out.');
  },
}));

export function selectQualityLabel(q: QualityTier): string {
  return q === 'high' ? 'High Fidelity' : q === 'balanced' ? 'Balanced' : 'Performance';
}
