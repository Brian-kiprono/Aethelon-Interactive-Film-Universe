import { ArrowRight, Heart, X } from 'lucide-react';
import { WORLD_MAP } from '../../data/worlds';
import { useUniverseStore } from '../../stores/useUniverseStore';
import { WorldArtwork } from './WorldArtwork';

export function PortalDossierModal() {
  const worldId = useUniverseStore((s) => s.selectedPortalWorldId);
  const setSelectedPortalWorldId = useUniverseStore((s) => s.setSelectedPortalWorldId);
  const navigateToScene = useUniverseStore((s) => s.navigateToScene);
  const progressByWorld = useUniverseStore((s) => s.progressByWorld);
  const user = useUniverseStore((s) => s.user);
  const toggleFavoriteWorld = useUniverseStore((s) => s.toggleFavoriteWorld);

  if (!worldId) return null;
  const world = WORLD_MAP[worldId];
  const prog = progressByWorld[worldId];
  const isFav = Boolean(user?.favoriteWorldIds.includes(worldId));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-dossier-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-white/15 bg-[#10141e] shadow-2xl">
        <div className="relative">
          <WorldArtwork worldId={world.id} className="aspect-video w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10141e] via-transparent to-black/40" />
          <button
            type="button"
            onClick={() => setSelectedPortalWorldId(null)}
            aria-label="Close portal preview"
            className="absolute top-3 right-3 rounded-lg bg-black/60 p-2 text-[#f2f0ec] transition-colors hover:bg-black/85"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#a8afbd]">
            <span>{world.genre}</span>
            <span aria-hidden="true">·</span>
            <span>{world.durationEstimate}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {prog.discoveredIds.length}/{world.entities.length} discoveries
            </span>
          </div>

          <h2 id="portal-dossier-title" className="mt-2 font-display text-3xl font-semibold text-[#f2f0ec]">
            {world.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#a8afbd]">{world.synopsis}</p>

          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="text-xs font-semibold text-[#f2f0ec]">Exploration Highlights</p>
            <ul className="mt-2 grid gap-1.5 text-xs text-[#a8afbd] sm:grid-cols-2">
              {world.features.map((feat) => (
                <li key={feat}>· {feat}</li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => toggleFavoriteWorld(world.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#f2f0ec] transition-colors hover:bg-white/5"
            >
              <Heart
                className={`h-3.5 w-3.5 ${isFav ? 'fill-[#d4a853] text-[#d4a853]' : ''}`}
                aria-hidden="true"
              />
              <span>{isFav ? 'Saved' : 'Save World'}</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedPortalWorldId(null)}
                className="rounded-lg px-4 py-2 text-xs font-medium text-[#a8afbd] hover:text-[#f2f0ec]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => navigateToScene(world.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#d4a853] px-5 py-2.5 text-xs font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d]"
              >
                <span>Enter World</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
