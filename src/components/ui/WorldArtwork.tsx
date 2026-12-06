import type { WorldId } from '../../types/universe';

interface WorldArtworkProps {
  worldId: WorldId;
  className?: string;
}

export function WorldArtwork({ worldId, className = '' }: WorldArtworkProps) {
  return (
    <div
      className={`relative overflow-hidden bg-[#0b0e15] ${className}`}
      aria-hidden="true"
    >
      {worldId === 'last-frontier' && (
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="lf-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#091326" />
              <stop offset="70%" stopColor="#162844" />
              <stop offset="100%" stopColor="#262938" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#lf-sky)" />
          <circle cx="96" cy="76" r="44" fill="#3b5e85" opacity="0.7" />
          <ellipse
            cx="96"
            cy="78"
            rx="78"
            ry="13"
            transform="rotate(-14 96 78)"
            fill="none"
            stroke="#93c5fd"
            strokeWidth="2.5"
            opacity="0.45"
          />
          <polygon points="0,225 0,165 85,152 165,172 250,148 345,168 400,150 400,225" fill="#181c26" />
          <polygon points="215,160 227,54 240,160" fill="#0d121d" />
          <line x1="227" y1="74" x2="227" y2="156" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M52 170 A34 34 0 0 1 120 170 Z" fill="#2c3545" />
          <circle cx="86" cy="166" r="3" fill="#f59e0b" />
        </svg>
      )}

      {worldId === 'forgotten-kingdom' && (
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="fk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#132229" />
              <stop offset="65%" stopColor="#263d3f" />
              <stop offset="100%" stopColor="#1c2a22" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#fk-sky)" />
          <circle cx="290" cy="64" r="24" fill="#fde6b8" opacity="0.25" />
          <polygon points="0,225 0,148 90,118 190,156 290,122 400,146 400,225" fill="#1b2a24" />
          <rect x="165" y="92" width="18" height="72" fill="#444c54" />
          <polygon points="162,92 174,64 186,92" fill="#2b3544" />
          <rect x="218" y="88" width="18" height="76" fill="#444c54" />
          <polygon points="215,88 227,60 239,88" fill="#2b3544" />
          <rect x="183" y="122" width="35" height="42" fill="#3a4149" />
          <rect x="70" y="138" width="14" height="65" fill="#7dd3fc" opacity="0.5" />
          <circle cx="200" cy="144" r="4" fill="#d4a853" />
        </svg>
      )}

      {worldId === 'city-never-sleeps' && (
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="cn-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070a12" />
              <stop offset="100%" stopColor="#121b29" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#cn-sky)" />
          <rect x="26" y="34" width="54" height="191" fill="#111724" />
          <rect x="92" y="56" width="46" height="169" fill="#161f2e" />
          <rect x="258" y="42" width="52" height="183" fill="#131b29" />
          <rect x="322" y="24" width="56" height="201" fill="#0f1520" />
          <rect x="176" y="72" width="48" height="153" fill="#0e1420" />
          <rect x="0" y="114" width="400" height="6" fill="#222b3a" />
          <rect x="150" y="106" width="84" height="8" rx="2" fill="#2dd4bf" opacity="0.8" />
          <rect x="98" y="88" width="32" height="16" fill="#f43f5e" opacity="0.7" />
          <rect x="268" y="74" width="32" height="18" fill="#2dd4bf" opacity="0.65" />
          <line x1="165" y1="225" x2="188" y2="175" stroke="#2dd4bf" strokeOpacity="0.35" strokeWidth="2" />
          <line x1="235" y1="225" x2="212" y2="175" stroke="#f43f5e" strokeOpacity="0.35" strokeWidth="2" />
        </svg>
      )}

      {worldId === 'silent-ocean' && (
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="so-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#073147" />
              <stop offset="65%" stopColor="#052130" />
              <stop offset="100%" stopColor="#041520" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#so-sky)" />
          <polygon points="115,0 165,0 225,225 145,225" fill="#67e8f9" opacity="0.08" />
          <polygon points="220,0 265,0 320,225 250,225" fill="#67e8f9" opacity="0.06" />
          <path d="M0 192 Q100 176 200 190 T400 186 L400 225 L0 225 Z" fill="#132d3a" />
          <rect x="152" y="112" width="12" height="78" fill="#6d8591" />
          <rect x="192" y="102" width="12" height="88" fill="#7c94a1" />
          <rect x="234" y="128" width="12" height="62" fill="#6d8591" />
          <circle cx="198" cy="170" r="8" fill="#22d3ee" opacity="0.85" />
          <ellipse cx="95" cy="158" rx="34" ry="16" fill="#546a78" />
          <circle cx="126" cy="158" r="10" fill="#fbbf24" opacity="0.8" />
        </svg>
      )}

      {worldId === 'final-hour' && (
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="fh-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#261c16" />
              <stop offset="65%" stopColor="#4a3525" />
              <stop offset="100%" stopColor="#211d19" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#fh-sky)" />
          <circle cx="290" cy="86" r="34" fill="#fb923c" opacity="0.22" />
          <rect x="135" y="42" width="9" height="140" fill="#6e422e" />
          <rect x="242" y="42" width="9" height="140" fill="#6e422e" />
          <rect x="135" y="64" width="116" height="7" fill="#6e422e" />
          <polygon points="0,225 0,172 180,164 400,176 400,225" fill="#2b2621" />
          <polygon points="95,146 260,130 264,142 98,158" fill="#4a4642" />
          <rect x="66" y="162" width="54" height="22" rx="3" fill="#8c6d46" />
          <circle cx="193" cy="116" r="4" fill="#fb923c" />
        </svg>
      )}
    </div>
  );
}
