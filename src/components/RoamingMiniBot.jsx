import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const NON_SPOILER_TIPS = [
  'Divide in half!',
  'O(log n) speed',
  'Check mid first!',
  'Keep low <= high'
];

export function RoamingMiniBot() {
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [tipText, setTipText] = useState('');

  const botWrapRef = useRef(null);
  const facingRef = useRef(null);
  const tipIndexRef = useRef(0);
  const hoveredRef = useRef(false);

  useEffect(() => {
    hoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    if (!isVisible) return undefined;
    const el = botWrapRef.current;
    const faceEl = facingRef.current;
    if (!el || !faceEl) return undefined;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      const rightX = Math.max(24, (window.innerWidth || 1024) - 84);
      el.style.transform = `translate3d(${rightX}px, 0px, 0)`;
      return undefined;
    }

    let x = 48;
    let dir = 1;
    let pauseUntil = 0;
    let nextPauseAt = performance.now() + 3200;
    let hopPhase = 0;
    let rafId = null;

    function loop(now) {
      const maxW = Math.max(120, (window.innerWidth || 1024) - 72);

      if (!hoveredRef.current) {
        if (now < pauseUntil) {
          hopPhase += 0.12;
          const hopY = Math.abs(Math.sin(hopPhase)) * -3;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${hopY.toFixed(1)}px, 0)`;
        } else {
          if (now >= nextPauseAt) {
            pauseUntil = now + 1500 + Math.random() * 1000;
            nextPauseAt = pauseUntil + 2800 + Math.random() * 2400;
          } else {
            x += dir * 1.15;
            if (x >= maxW) {
              x = maxW;
              dir = -1;
            } else if (x <= 16) {
              x = 16;
              dir = 1;
            }
            hopPhase += 0.18;
            const walkBob = Math.abs(Math.sin(hopPhase)) * -2;
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${walkBob.toFixed(1)}px, 0)`;
          }
        }
      }

      faceEl.style.transform = `scaleX(${dir})`;
      rafId = window.requestAnimationFrame(loop);
    }

    rafId = window.requestAnimationFrame(loop);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isVisible]);

  function handleBotClick() {
    const nextTip = NON_SPOILER_TIPS[tipIndexRef.current % NON_SPOILER_TIPS.length];
    tipIndexRef.current += 1;
    setTipText(nextTip);
    setIsJumping(true);
    window.setTimeout(() => setIsJumping(false), 550);
    window.setTimeout(() => {
      setTipText((curr) => (curr === nextTip ? '' : curr));
    }, 2000);
  }

  if (!isVisible) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-2 left-0 right-0 z-40 h-16 overflow-hidden"
      aria-label="Autonomous mini robot companion"
    >
      <div
        ref={botWrapRef}
        className="pointer-events-auto absolute bottom-1 left-0 flex items-end gap-1"
        style={{ transform: 'translate3d(48px, 0px, 0)' }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* 2-second Non-Spoiler Speech Chip */}
        {tipText && (
          <div
            role="status"
            className="mb-9 whitespace-nowrap rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-sm"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            {tipText}
          </div>
        )}

        <div className="relative flex flex-col items-center">
          {/* Subtle Close / Hide Button */}
          <button
            type="button"
            onClick={() => setIsVisible(false)}
            aria-label="Hide mini robot"
            className="absolute -right-3 -top-2 z-10 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-muted)] opacity-75 hover:opacity-100"
          >
            <X className="h-2.5 w-2.5" aria-hidden="true" />
          </button>

          {/* Cute ~42px Pure CSS 3D Chotu Bot */}
          <button
            type="button"
            onClick={handleBotClick}
            aria-label="Click mini robot for a Binary Search tip"
            className={`cursor-pointer select-none focus:outline-none ${
              isJumping ? '-translate-y-3 rotate-[360deg] transition-transform duration-500' : ''
            }`}
          >
            <div ref={facingRef} className="flex flex-col items-center">
              {/* Tiny Antenna */}
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--robot-visor)' }}
              />
              <span className="h-1 w-0.5 bg-[var(--robot-limb)]" />

              {/* Mini Rounded Cube Head */}
              <div
                className="flex h-4 w-6 items-center justify-around rounded-md border px-1"
                style={{
                  backgroundColor: 'var(--robot-body)',
                  borderColor: 'var(--robot-body-border)'
                }}
              >
                <span
                  className="robot-eye-blink h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--robot-visor)' }}
                />
                <span
                  className="robot-eye-blink h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--robot-visor)' }}
                />
              </div>

              {/* Mini Torso + Swinging Arms */}
              <div className="mt-0.5 flex items-center">
                <span
                  className={`mr-0.5 h-2.5 w-1 rounded-full ${
                    isHovered ? '-rotate-45' : ''
                  } transition-transform`}
                  style={{ backgroundColor: 'var(--robot-limb)' }}
                />
                <div
                  className="h-3 w-4 rounded border"
                  style={{
                    backgroundColor: 'var(--robot-body)',
                    borderColor: 'var(--robot-body-border)'
                  }}
                />
                <span
                  className={`ml-0.5 h-2.5 w-1 rounded-full ${
                    isHovered ? 'rotate-45' : ''
                  } transition-transform`}
                  style={{ backgroundColor: 'var(--robot-limb)' }}
                />
              </div>

              {/* Mini Feet + Soft Shadow */}
              <div className="flex gap-1.5">
                <span className="h-1 w-1.5 rounded-b bg-[var(--robot-limb)]" />
                <span className="h-1 w-1.5 rounded-b bg-[var(--robot-limb)]" />
              </div>
              <span className="mt-0.5 h-1 w-5 rounded-full bg-slate-900/25 blur-[1px]" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
