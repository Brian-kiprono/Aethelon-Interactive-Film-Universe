import { useState } from 'react';
import { WORLD_DEFINITIONS } from '../../data/worlds';
import { audioEngine } from '../../services/audio/AudioEngine';
import { useUniverseStore } from '../../stores/useUniverseStore';
import type { WorldId } from '../../types/universe';
import { WorldArtwork } from './WorldArtwork';

export function WebGLFallbackView() {
  const [selectedId, setSelectedId] = useState<WorldId>('last-frontier');
  const progressByWorld = useUniverseStore((s) => s.progressByWorld);
  const recordDiscovery = useUniverseStore((s) => s.recordDiscovery);

  const world = WORLD_DEFINITIONS.find((w) => w.id === selectedId) ?? WORLD_DEFINITIONS[0];
  const prog = progressByWorld[world.id];

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[#090b10] px-6 py-10 text-[#f2f0ec]">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold">Aethelon</h1>
            <p className="mt-1 text-xs text-[#a8afbd]">
              Accessible Story Edition · WebGL hardware acceleration is unavailable on this device
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {WORLD_DEFINITIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedId(w.id);
                  audioEngine.unlock();
                  audioEngine.setSceneSoundscape(w.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedId === w.id
                    ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2f0ec]'
                    : 'border-white/10 text-[#a8afbd] hover:text-[#f2f0ec]'
                }`}
              >
                {w.title}
              </button>
            ))}
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-xl border border-white/10 lg:col-span-6">
            <WorldArtwork worldId={world.id} className="aspect-video w-full" />
          </div>
          <div className="space-y-3 lg:col-span-6">
            <p className="text-xs text-[#d4a853]">{world.genre}</p>
            <h2 className="font-display text-4xl font-semibold">{world.title}</h2>
            <p className="text-sm leading-relaxed text-[#a8afbd]">{world.synopsis}</p>
            <p className="text-xs text-[#707887]">{world.directorNote}</p>
          </div>
        </section>

        <section className="space-y-3 border-t border-white/10 pt-6">
          <h3 className="font-display text-2xl font-semibold">Interactive Archive Entries</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {world.entities.map((entity) => {
              const found = prog.discoveredIds.includes(entity.id);
              return (
                <div
                  key={entity.id}
                  className="rounded-xl border border-white/10 bg-[#10141e] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#d4a853]">{entity.subtitle}</p>
                      <h4 className="mt-1 font-display text-xl font-semibold">{entity.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => recordDiscovery(entity)}
                      className="rounded-md border border-white/15 px-3 py-1 text-xs font-medium hover:bg-white/5"
                    >
                      {found ? 'Recorded' : 'Inspect'}
                    </button>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#a8afbd]">
                    {entity.dialogueLines[0]}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
