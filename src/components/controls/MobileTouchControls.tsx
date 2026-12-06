import { useRef, useState } from 'react';

interface MobileTouchControlsProps {
  onJoystickMove: (x: number, y: number) => void;
  onCameraRotate: (deltaYaw: number, deltaPitch: number) => void;
  onJump: () => void;
}

export function MobileTouchControls({
  onJoystickMove,
  onCameraRotate,
  onJump,
}: MobileTouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ x: number; y: number } | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky });
    onJoystickMove(kx / maxR, -ky / maxR);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex items-end justify-between px-5 md:hidden">
      {/* Virtual Movement Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pressure === 0) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          setKnob({ x: 0, y: 0 });
          onJoystickMove(0, 0);
        }}
        onPointerCancel={() => {
          setKnob({ x: 0, y: 0 });
          onJoystickMove(0, 0);
        }}
        className="pointer-events-auto relative h-24 w-24 touch-none rounded-full border border-white/20 bg-[#0d1017]/80"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="absolute top-1/2 left-1/2 -mt-5 -ml-5 h-10 w-10 rounded-full bg-[#d4a853]/85"
        />
      </div>

      {/* Right-side Look Pad + Jump Button */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          onClick={onJump}
          className="h-12 min-w-[56px] rounded-xl border border-white/20 bg-[#0d1017]/85 px-3 text-xs font-semibold text-[#f2f0ec] active:bg-white/15"
        >
          Jump
        </button>

        <div
          aria-label="Touch camera look pad"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            lookRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!lookRef.current) return;
            const dx = e.clientX - lookRef.current.x;
            const dy = e.clientY - lookRef.current.y;
            lookRef.current = { x: e.clientX, y: e.clientY };
            onCameraRotate(dx * 0.008, dy * 0.006);
          }}
          onPointerUp={() => {
            lookRef.current = null;
          }}
          onPointerCancel={() => {
            lookRef.current = null;
          }}
          className="flex h-20 w-20 touch-none items-center justify-center rounded-xl border border-white/20 bg-[#0d1017]/80 text-[11px] font-medium text-[#a8afbd]"
        >
          Look
        </div>
      </div>
    </div>
  );
}
