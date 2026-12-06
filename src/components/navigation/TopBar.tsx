import { useUniverseStore } from '../../stores/useUniverseStore';

export function TopBar() {
  const activeScene = useUniverseStore((s) => s.activeScene);
  const user = useUniverseStore((s) => s.user);
  const navigateToScene = useUniverseStore((s) => s.navigateToScene);
  const setActiveModal = useUniverseStore((s) => s.setActiveModal);

  return (
    <header className="pointer-events-auto fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-8 border-b border-white/10 bg-[#090b10]/88 px-5 py-3.5 sm:px-8">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => navigateToScene('hub')}
        className="font-display text-2xl font-semibold tracking-tight text-[#f2f0ec] transition-colors hover:text-[#d4a853] whitespace-nowrap shrink-0"
      >
        Aethelon
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav aria-label="Universe navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#a8afbd]">
        <button
          type="button"
          onClick={() => navigateToScene('hub')}
          className={`transition-colors hover:text-[#f2f0ec] whitespace-nowrap shrink-0 ${
            activeScene === 'hub' ? 'text-[#f2f0ec] underline decoration-[#d4a853] underline-offset-8' : ''
          }`}
        >
          Archive Hub
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('worlds')}
          className="transition-colors hover:text-[#f2f0ec] whitespace-nowrap shrink-0"
        >
          Worlds
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('journal')}
          className="transition-colors hover:text-[#f2f0ec] whitespace-nowrap shrink-0"
        >
          Journal
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('settings')}
          className="transition-colors hover:text-[#f2f0ec] whitespace-nowrap shrink-0"
        >
          Settings
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setActiveModal('account')}
          className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#f2f0ec] transition-colors hover:border-[#d4a853]/60 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          {user ? user.displayName.split(' ')[0] : 'Sign In'}
        </button>
      </div>
    </header>
  );
}
