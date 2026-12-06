import { ChevronDown, ChevronUp, Compass, Volume2, VolumeX } from 'lucide-react';
import { WORLD_MAP } from '../../data/worlds';
import { useUniverseStore } from '../../stores/useUniverseStore';
import type { DestinationPoint } from '../../types/universe';

interface BottomControlDockProps {
  onTeleport: (dest: DestinationPoint) => void;
  onTriggerWorldEvent: (eventId: string) => void;
  onInteract: () => void;
}

export function BottomControlDock({
  onTeleport,
  onTriggerWorldEvent,
  onInteract,
}: BottomControlDockProps) {
  const activeScene = useUniverseStore((s) => s.activeScene);
  const hudCollapsed = useUniverseStore((s) => s.hudCollapsed);
  const setHudCollapsed = useUniverseStore((s) => s.setHudCollapsed);
  const nearbyEntity = useUniverseStore((s) => s.nearbyEntity);
  const preferences = useUniverseStore((s) => s.preferences);
  const updatePreferences = useUniverseStore((s) => s.updatePreferences);
  const navigateToScene = useUniverseStore((s) => s.navigateToScene);
  const setActiveModal = useUniverseStore((s) => s.setActiveModal);

  const world = activeScene !== 'hub' ? WORLD_MAP[activeScene] : null;
  const primaryEvent = world?.events[0] ?? null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-full max-w-[min(920px,94vw)] -translate-x-1/2 flex-col items-center gap-2">
      {/* Contextual proximity interaction prompt */}
      {nearbyEntity && (
        <button
          type="button"
          onClick={onInteract}
          className="pointer-events-auto flex items-center gap-3 rounded-lg border border-[#d4a853]/50 bg-[#0d111a]/95 px-4 py-2 text-sm font-medium text-[#f2f0ec] shadow-lg transition-transform hover:scale-[1.02]"
        >
          <span className="font-mono-tabular text-xs font-semibold text-[#d4a853]">[E]</span>
          <span className="whitespace-nowrap">
            {nearbyEntity.kind === 'portal'
              ? `Open ${nearbyEntity.title}`
              : `Inspect ${nearbyEntity.title}`}
          </span>
        </button>
      )}

      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={() => setHudCollapsed(!hudCollapsed)}
        aria-expanded={!hudCollapsed}
        className="pointer-events-auto flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0d1017]/90 px-3 py-1 text-xs font-medium text-[#a8afbd] transition-colors hover:text-[#f2f0ec]"
      >
        {hudCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Collapsible unified bottom dock */}
      {!hudCollapsed && (
        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0d1017]/94 px-4 py-2.5 shadow-2xl">
          {/* Scene label & quick destination jumps */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#f2f0ec] whitespace-nowrap">
              {world ? world.title : 'Astral Archive Hub'}
            </span>
            <span className="text-xs text-[#707887]" aria-hidden="true">
              ·
            </span>
            {world ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {world.destinations.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => onTeleport(dest)}
                    className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#a8afbd] transition-colors hover:border-white/25 hover:text-[#f2f0ec] whitespace-nowrap"
                  >
                    {dest.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-xs text-[#a8afbd]">
                WASD to walk · Drag to look · Approach or click a portal
              </span>
            )}
          </div>

          {/* World event, return to hub, mobile drawers, and audio mute */}
          <div className="flex items-center gap-2 shrink-0">
            {primaryEvent && (
              <button
                type="button"
                onClick={() => onTriggerWorldEvent(primaryEvent.id)}
                className="rounded-md bg-[#d4a853] px-3 py-1.5 text-xs font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d] whitespace-nowrap"
              >
                {primaryEvent.triggerLabel}
              </button>
            )}

            {world && (
              <button
                type="button"
                onClick={() => navigateToScene('hub')}
                className="flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#f2f0ec] transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hub</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveModal('worlds')}
              className="md:hidden rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-[#f2f0ec] whitespace-nowrap"
            >
              Worlds
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('journal')}
              className="md:hidden rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-[#f2f0ec] whitespace-nowrap"
            >
              Journal
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ muted: !preferences.muted })}
              aria-label={preferences.muted ? 'Unmute audio' : 'Mute audio'}
              className="rounded-md border border-white/15 p-1.5 text-[#a8afbd] transition-colors hover:text-[#f2f0ec]"
            >
              {preferences.muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
