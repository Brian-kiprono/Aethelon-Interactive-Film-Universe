import { useEffect, useMemo, useRef } from 'react';
import { MobileTouchControls } from './components/controls/MobileTouchControls';
import { BottomControlDock } from './components/navigation/BottomControlDock';
import { TopBar } from './components/navigation/TopBar';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LandingOverlay } from './components/ui/LandingOverlay';
import { PortalDossierModal } from './components/ui/PortalDossierModal';
import { StoryInspectionModal } from './components/ui/StoryInspectionModal';
import { UniverseModals } from './components/ui/UniverseModals';
import { WebGLFallbackView } from './components/ui/WebGLFallbackView';
import { WORLD_MAP } from './data/worlds';
import { isWebGLAvailable, UniverseStage } from './scene/core/UniverseStage';
import { audioEngine } from './services/audio/AudioEngine';
import { useUniverseStore } from './stores/useUniverseStore';

function UniverseCanvasShell() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<UniverseStage | null>(null);

  const hasEnteredUniverse = useUniverseStore((s) => s.hasEnteredUniverse);
  const activeScene = useUniverseStore((s) => s.activeScene);
  const isLoadingWorld = useUniverseStore((s) => s.isLoadingWorld);
  const worldLoadError = useUniverseStore((s) => s.worldLoadError);
  const contextLost = useUniverseStore((s) => s.contextLost);
  const introPlaying = useUniverseStore((s) => s.introPlaying);
  const toastMessage = useUniverseStore((s) => s.toastMessage);
  const quality = useUniverseStore((s) => s.preferences.quality);
  const reducedMotion = useUniverseStore((s) => s.preferences.reducedMotion);

  const navigateToScene = useUniverseStore((s) => s.navigateToScene);

  // Initialize persistence & auth listener once
  useEffect(() => {
    const unsub = useUniverseStore.getState().initPersistence();
    return () => {
      unsub();
    };
  }, []);

  // Global keyboard shortcuts (Escape to close modals, H to toggle Zen HUD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        const st = useUniverseStore.getState();
        if (st.inspectedEntity) st.inspectEntity(null);
        else if (st.selectedPortalWorldId) st.setSelectedPortalWorldId(null);
        else if (st.activeModal) st.setActiveModal(null);
        else if (st.introPlaying) stageRef.current?.skipIntro();
      } else if (e.code === 'KeyH') {
        const st = useUniverseStore.getState();
        st.setHudCollapsed(!st.hudCollapsed);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize WebGL UniverseStage once when entering the universe
  useEffect(() => {
    if (!hasEnteredUniverse || !mountRef.current || stageRef.current) return;

    const initialPrefs = useUniverseStore.getState().preferences;
    const stage = new UniverseStage(
      mountRef.current,
      initialPrefs.quality,
      initialPrefs.reducedMotion,
      {
        onNearbyInteractableChange: (spec) => useUniverseStore.getState().setNearbyEntity(spec),
        onSelectInteractable: (spec) => useUniverseStore.getState().inspectEntity(spec),
        onSceneLoaded: (sceneId) => useUniverseStore.getState().setWorldLoaded(sceneId),
        onIntroStateChange: (playing) => useUniverseStore.getState().setIntroPlaying(playing),
        onContextLost: (lost) => useUniverseStore.getState().setContextLost(lost),
        onLoadError: (msg) => useUniverseStore.getState().setWorldLoadError(msg),
      },
    );
    stageRef.current = stage;

    return () => {
      stage.dispose();
      stageRef.current = null;
      audioEngine.stopAllBeds();
    };
  }, [hasEnteredUniverse]);

  // Stream active scene whenever activeScene changes after entry
  useEffect(() => {
    if (!hasEnteredUniverse || !stageRef.current) return;
    void stageRef.current.loadScene(activeScene);
  }, [hasEnteredUniverse, activeScene]);

  // Sync runtime quality & reduced-motion changes without tearing down WebGL
  useEffect(() => {
    stageRef.current?.setQuality(quality);
  }, [quality]);

  useEffect(() => {
    stageRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const activeWorldTitle = activeScene === 'hub' ? 'Astral Archive Hub' : WORLD_MAP[activeScene].title;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090b10]">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 z-0" aria-label="Interactive 3D Film World" />

      {!hasEnteredUniverse && <LandingOverlay />}

      {hasEnteredUniverse && (
        <>
          <TopBar />

          {/* Cinematic Intro Skip button */}
          {introPlaying && (
            <div className="fixed top-20 right-6 z-30">
              <button
                type="button"
                onClick={() => stageRef.current?.skipIntro()}
                className="rounded-lg border border-white/20 bg-[#0d1017]/90 px-4 py-2 text-xs font-semibold text-[#f2f0ec] transition-colors hover:border-[#d4a853]"
              >
                Skip Intro
              </button>
            </div>
          )}

          {/* Discovery Toast */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-[#d4a853]/45 bg-[#0d1017]/95 px-4 py-2 text-xs font-medium text-[#f2f0ec] shadow-xl"
            >
              {toastMessage}
            </div>
          )}

          {/* World Streaming Overlay */}
          {isLoadingWorld && (
            <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#090b10]/92 text-center">
              <p className="text-xs font-medium tracking-wider text-[#d4a853]">Loading Environment</p>
              <h2 className="mt-2 font-display text-4xl font-semibold text-[#f2f0ec]">
                {activeWorldTitle}
              </h2>
              <p className="mt-2 text-xs text-[#a8afbd]">
                Preparing procedural terrain, lighting, and spatial soundscape…
              </p>
            </div>
          )}

          {/* WebGL Context Lost Banner */}
          {contextLost && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b10]/95 p-6">
              <div className="max-w-md rounded-xl border border-white/15 bg-[#10141e] p-6">
                <h2 className="font-display text-2xl font-semibold text-[#f2f0ec]">
                  Graphics Context Paused
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#a8afbd]">
                  Your device paused WebGL rendering. Reload the page or lower rendering quality in
                  Settings if this persists.
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 rounded-lg bg-[#d4a853] px-4 py-2 text-xs font-semibold text-[#090b10]"
                >
                  Restore Session
                </button>
              </div>
            </div>
          )}

          {/* World Load Error State */}
          {worldLoadError && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090b10]/95 p-6">
              <div className="max-w-md rounded-xl border border-white/15 bg-[#10141e] p-6">
                <h2 className="font-display text-2xl font-semibold text-[#f2f0ec]">
                  Unable to Load World
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#a8afbd]">{worldLoadError}</p>
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => void stageRef.current?.loadScene(activeScene)}
                    className="rounded-lg bg-[#d4a853] px-4 py-2 text-xs font-semibold text-[#090b10]"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToScene('hub')}
                    className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#f2f0ec]"
                  >
                    Return to Hub
                  </button>
                </div>
              </div>
            </div>
          )}

          <MobileTouchControls
            onJoystickMove={(x, y) => stageRef.current?.setVirtualJoystick(x, y)}
            onCameraRotate={(dy, dp) => stageRef.current?.rotateCamera(dy, dp)}
            onJump={() => stageRef.current?.triggerJump()}
          />

          <BottomControlDock
            onTeleport={(dest) => stageRef.current?.teleportTo(dest.position, dest.lookAt)}
            onTriggerWorldEvent={(eventId) => {
              audioEngine.unlock();
              audioEngine.playEventSwell();
              stageRef.current?.triggerWorldEvent(eventId);
              if (activeScene !== 'hub') {
                useUniverseStore.getState().recordEventActivation(activeScene, eventId);
              }
              useUniverseStore.getState().showToast('Environmental sequence activated.');
            }}
            onInteract={() => stageRef.current?.interactWithNearby()}
          />

          <PortalDossierModal />
          <StoryInspectionModal />
          <UniverseModals />
        </>
      )}
    </div>
  );
}

export default function App() {
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  return (
    <ErrorBoundary>
      {webglSupported ? <UniverseCanvasShell /> : <WebGLFallbackView />}
    </ErrorBoundary>
  );
}
