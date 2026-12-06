import { ArrowRight, Check, X } from 'lucide-react';
import { WORLD_DEFINITIONS } from '../../data/worlds';
import { isFirebaseConfigured } from '../../services/firebase/firebaseClient';
import { useUniverseStore } from '../../stores/useUniverseStore';
import type { QualityTier } from '../../types/universe';
import { WorldArtwork } from './WorldArtwork';

export function UniverseModals() {
  const activeModal = useUniverseStore((s) => s.activeModal);
  const setActiveModal = useUniverseStore((s) => s.setActiveModal);
  const navigateToScene = useUniverseStore((s) => s.navigateToScene);
  const progressByWorld = useUniverseStore((s) => s.progressByWorld);
  const preferences = useUniverseStore((s) => s.preferences);
  const updatePreferences = useUniverseStore((s) => s.updatePreferences);
  const resetLocalProgress = useUniverseStore((s) => s.resetLocalProgress);

  const user = useUniverseStore((s) => s.user);
  const authLoading = useUniverseStore((s) => s.authLoading);
  const authError = useUniverseStore((s) => s.authError);
  const syncStatus = useUniverseStore((s) => s.syncStatus);
  const signInGoogle = useUniverseStore((s) => s.signInGoogle);
  const signOutUser = useUniverseStore((s) => s.signOutUser);

  if (!activeModal) return null;

  const close = () => setActiveModal(null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Archive panel"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#10141e] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#f2f0ec]">
            {activeModal === 'worlds' && 'Cinematic Worlds'}
            {activeModal === 'journal' && 'Discovery Journal'}
            {activeModal === 'settings' && 'Experience Settings'}
            {activeModal === 'account' && 'Explorer Account & Cloud Sync'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close dialog"
            className="rounded-lg border border-white/10 p-2 text-[#a8afbd] transition-colors hover:text-[#f2f0ec]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 cinema-scroll">
          {activeModal === 'worlds' && (
            <div className="grid gap-5 sm:grid-cols-2">
              {WORLD_DEFINITIONS.map((world) => {
                const prog = progressByWorld[world.id];
                return (
                  <div
                    key={world.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#141925]"
                  >
                    <WorldArtwork worldId={world.id} className="aspect-video w-full" />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="text-xs text-[#a8afbd]">
                          {world.genre} · {world.durationEstimate}
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-semibold text-[#f2f0ec]">
                          {world.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#a8afbd]">
                          {world.atmosphereSummary}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                        <span className="font-mono-tabular text-xs text-[#707887]">
                          {prog.discoveredIds.length}/{world.entities.length} found
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateToScene(world.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a853] px-3.5 py-1.5 text-xs font-semibold text-[#090b10] hover:bg-[#e5be6d]"
                        >
                          <span>Enter</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'journal' && (
            <div className="space-y-6">
              <p className="text-sm text-[#a8afbd]">
                Every story chapter, artifact, and character discovered across the universe is
                recorded here and remains readable without 3D navigation.
              </p>
              {WORLD_DEFINITIONS.map((world) => {
                const prog = progressByWorld[world.id];
                return (
                  <div
                    key={world.id}
                    className="rounded-xl border border-white/10 bg-[#141925] p-5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#f2f0ec]">
                          {world.title}
                        </h3>
                        <p className="text-xs text-[#a8afbd]">
                          {world.subtitle} ·{' '}
                          <span className="font-mono-tabular">
                            {prog.discoveredIds.length}/{world.entities.length} discoveries
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateToScene(world.id)}
                        className="text-xs font-semibold text-[#d4a853] hover:underline"
                      >
                        Visit World
                      </button>
                    </div>

                    <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
                      {world.chapters.map((ch) => {
                        const unlocked = prog.completedChapterIds.includes(ch.id);
                        return (
                          <div
                            key={ch.id}
                            className="rounded-lg border border-white/10 bg-[#0e121b] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#f2f0ec]">
                                Chapter {ch.number}. {ch.title}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  unlocked ? 'text-[#4ade80]' : 'text-[#707887]'
                                }`}
                              >
                                {unlocked && <Check className="h-3 w-3" aria-hidden="true" />}
                                {unlocked ? 'Unlocked' : 'Undiscovered'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#a8afbd]">
                              {unlocked
                                ? ch.excerpt
                                : `Explore ${world.title} and inspect its artifacts to unlock this chapter.`}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'settings' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#f2f0ec]">Rendering Quality</h3>
                <p className="mt-1 text-xs text-[#a8afbd]">
                  Adjust pixel ratio, real-time shadows, foliage density, and post-processing bloom.
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(['low', 'balanced', 'high'] as QualityTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updatePreferences({ quality: tier })}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                        preferences.quality === tier
                          ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2f0ec]'
                          : 'border-white/10 bg-white/5 text-[#a8afbd] hover:text-[#f2f0ec]'
                      }`}
                    >
                      {tier === 'low' ? 'Performance' : tier === 'balanced' ? 'Balanced' : 'High Fidelity'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-5">
                <h3 className="text-sm font-semibold text-[#f2f0ec]">Audio Mix</h3>
                {(
                  [
                    ['masterVolume', 'Master Volume'],
                    ['musicVolume', 'Musical Pads'],
                    ['ambientVolume', 'Environmental Ambience'],
                    ['effectsVolume', 'Interactions & Events'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-xs text-[#a8afbd]">
                      <span>{label}</span>
                      <span className="font-mono-tabular">
                        {Math.round(preferences[key] * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={preferences[key]}
                      onChange={(e) => updatePreferences({ [key]: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-[#d4a853]"
                    />
                  </label>
                ))}

                <label className="flex items-center justify-between pt-2 text-xs text-[#f2f0ec]">
                  <span>Mute All Audio</span>
                  <input
                    type="checkbox"
                    checked={preferences.muted}
                    onChange={(e) => updatePreferences({ muted: e.target.checked })}
                    className="h-4 w-4 accent-[#d4a853]"
                  />
                </label>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-5">
                <h3 className="text-sm font-semibold text-[#f2f0ec]">Accessibility & Data</h3>
                <label className="flex items-center justify-between text-xs text-[#f2f0ec]">
                  <span>Reduced Motion (skips camera fly-ins and softens damping)</span>
                  <input
                    type="checkbox"
                    checked={preferences.reducedMotion}
                    onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                    className="h-4 w-4 accent-[#d4a853]"
                  />
                </label>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={resetLocalProgress}
                    className="rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/10"
                  >
                    Reset Local Exploration Progress
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeModal === 'account' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/10 bg-[#141925] p-5">
                <p className="text-xs font-medium text-[#d4a853]">
                  Sync Status:{' '}
                  {syncStatus === 'synced'
                    ? 'Cloud Synchronized (Firestore)'
                    : syncStatus === 'syncing'
                      ? 'Synchronizing…'
                      : syncStatus === 'local'
                        ? 'Local Browser Session'
                        : 'Offline Local Fallback'}
                </p>

                {user ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#f2f0ec]">
                        {user.displayName}
                      </h3>
                      {user.email && <p className="text-xs text-[#a8afbd]">{user.email}</p>}
                    </div>
                    <p className="text-xs leading-relaxed text-[#a8afbd]">
                      Your discovered artifacts, unlocked chapters, saved worlds, and audio/quality
                      preferences synchronize securely to your private Firestore profile.
                    </p>
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#f2f0ec] hover:bg-white/5"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-4">
                    <h3 className="font-display text-2xl font-semibold text-[#f2f0ec]">
                      Optional Cloud Synchronization
                    </h3>
                    <p className="text-xs leading-relaxed text-[#a8afbd]">
                      Every world is open to explore without an account. Sign in with Google to
                      synchronize your discovery journal and preferences across devices.
                    </p>
                    {authError && (
                      <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                        {authError}
                      </p>
                    )}
                    {isFirebaseConfigured ? (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void signInGoogle()}
                        className="rounded-lg bg-[#d4a853] px-5 py-2.5 text-xs font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d] disabled:opacity-50"
                      >
                        {authLoading ? 'Connecting…' : 'Sign In with Google'}
                      </button>
                    ) : (
                      <p className="text-xs text-[#a8afbd]">
                        Firebase credentials are not configured in this environment; exploration
                        progress is saved locally in your browser.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
