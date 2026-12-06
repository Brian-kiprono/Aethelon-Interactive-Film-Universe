import { ArrowRight } from 'lucide-react';
import { WORLD_DEFINITIONS } from '../../data/worlds';
import { useUniverseStore } from '../../stores/useUniverseStore';
import { WorldArtwork } from './WorldArtwork';

export function LandingOverlay() {
  const enterUniverse = useUniverseStore((s) => s.enterUniverse);
  const navigateToScene = useUniverseStore((s) => s.navigateToScene);

  return (
    <main className="fixed inset-0 z-40 overflow-y-auto bg-[#090b10] text-[#f2f0ec] cinema-scroll">
      <div className="mx-auto flex min-h-full max-w-[1180px] flex-col justify-between px-6 py-10 sm:px-10 sm:py-14">
        {/* Top Wordmark */}
        <div className="flex items-center justify-between border-b border-white/10 pb-6">
          <span className="font-display text-2xl font-semibold tracking-tight text-[#f2f0ec]">
            Aethelon
          </span>
          <span className="text-xs font-medium text-[#a8afbd]">
            Interactive Film Universe · Real-Time 3D Archive
          </span>
        </div>

        {/* Editorial Hero */}
        <section className="my-10 grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wide text-[#d4a853]">
              Five Original Cinematic Worlds
            </p>
            <h1 className="mt-3 font-display text-5xl leading-[1.04] font-semibold tracking-tight text-[#f2f0ec] sm:text-6xl">
              Step Inside Living Film Worlds
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#a8afbd]">
              Enter the Astral Archive, walk through interdimensional portals, uncover lost
              expeditions and sunken sanctuaries, and interact with characters and relics at your
              own pace.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => enterUniverse('hub')}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#d4a853] px-6 py-3 text-sm font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d] whitespace-nowrap"
              >
                <span>Enter the Universe</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigateToScene('last-frontier')}
                className="rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#f2f0ec] transition-colors hover:bg-white/5 whitespace-nowrap"
              >
                Jump to First World
              </button>
            </div>
          </div>

          {/* Architectural Astrolabe Emblem */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0e121b] p-6">
              <svg viewBox="0 0 320 220" className="h-48 w-full" aria-hidden="true">
                <circle cx="160" cy="110" r="82" fill="none" stroke="rgba(212,168,83,0.35)" strokeWidth="1.2" />
                <circle cx="160" cy="110" r="56" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                <ellipse
                  cx="160"
                  cy="110"
                  rx="92"
                  ry="28"
                  transform="rotate(-22 160 110)"
                  fill="none"
                  stroke="#d4a853"
                  strokeWidth="1.5"
                  opacity="0.7"
                />
                <ellipse
                  cx="160"
                  cy="110"
                  rx="92"
                  ry="28"
                  transform="rotate(28 160 110)"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.2"
                  opacity="0.55"
                />
                <polygon points="160,86 176,110 160,134 144,110" fill="#d4a853" opacity="0.9" />
              </svg>
              <p className="mt-4 text-xs leading-relaxed text-[#a8afbd]">
                Desktop: WASD or Arrow keys to move, drag to look, Space to jump, E to inspect.
                Mobile: Virtual joystick and touch look controls included.
              </p>
            </div>
          </div>
        </section>

        {/* Direct World Selection Strip */}
        <section aria-label="Featured worlds" className="border-t border-white/10 pt-8">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#f2f0ec]">
              Available Productions
            </h2>
            <span className="text-xs text-[#707887]">Select a world to enter directly</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORLD_DEFINITIONS.map((world) => (
              <button
                key={world.id}
                type="button"
                onClick={() => navigateToScene(world.id)}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#10141e] text-left transition-colors hover:border-[#d4a853]/50"
              >
                <WorldArtwork worldId={world.id} className="aspect-video w-full" />
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-medium text-[#a8afbd]">{world.genre}</p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#f2f0ec] group-hover:text-[#d4a853]">
                      {world.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-xs font-medium text-[#d4a853]">Enter World</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
