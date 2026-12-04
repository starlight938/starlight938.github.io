import { useEffect, useId, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';

interface LightPullRopeProps {
  lightsOn: boolean;
  prompt: string;
  activatedLabel: string;
  onPullComplete: (origin: { x: number; y: number }) => void;
}

const BASE_CHAIN_LENGTH = 76;
const MAX_PULL_PX = 60;
const TRIGGER_PULL_PX = 26;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function LightPullRope({
  lightsOn,
  prompt,
  activatedLabel,
  onPullComplete,
}: LightPullRopeProps) {
  const arrowGradId = useId();
  const pullY = useMotionValue(0);
  const [isPulledPastThreshold, setIsPulledPastThreshold] = useState(false);
  const [isClicking, setIsClicking] = useState(false);

  const lampCenterRef = useRef<HTMLDivElement | null>(null);
  const ropeAssemblyRef = useRef<HTMLDivElement | null>(null);
  const arrowContainerRef = useRef<HTMLDivElement | null>(null);
  const ropeGlowRef = useRef<HTMLDivElement | null>(null);
  const acornHandleGlowRef = useRef<HTMLSpanElement | null>(null);
  const triggeredRef = useRef(false);
  const lightsOnRef = useRef(lightsOn);

  // Sync cord length 1:1 with handle displacement so the chain & handle NEVER split apart
  const chainHeight = useTransform(pullY, (y) => BASE_CHAIN_LENGTH + Math.max(0, y));
  const filamentStretchOpacity = useTransform(pullY, [0, TRIGGER_PULL_PX, MAX_PULL_PX], [0.45, 0.85, 1]);

  useEffect(() => {
    lightsOnRef.current = lightsOn;
    if (!lightsOn) {
      triggeredRef.current = false;
      setIsPulledPastThreshold(false);
      setIsClicking(false);
      pullY.set(0);
    }
  }, [lightsOn, pullY]);

  // Illuminate the curving golden arrow and intensify rope glow only when torch light falls on them
  useEffect(() => {
    const headlineEl = document.getElementById('timer-headline');
    const headlineRect = headlineEl?.getBoundingClientRect();
    const initX = window.innerWidth * 0.5;
    const initY = headlineRect
      ? Math.round(headlineRect.top + headlineRect.height * 0.65)
      : Math.round(Math.min(110, window.innerHeight * 0.14));
    const target = { x: initX, y: initY };
    const current = { x: target.x, y: target.y };
    let hasMoved = false;

    const updatePos = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      hasMoved = true;
    };

    const handlePointerMove = (e: PointerEvent) => updatePos(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updatePos(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) updatePos(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;

    const tick = () => {
      const ease = prefersReducedMotion ? 1 : 0.22;
      current.x += (target.x - current.x) * ease;
      current.y += (target.y - current.y) * ease;

      const arrowEl = arrowContainerRef.current;
      const ropeEl = ropeAssemblyRef.current;
      const lampEl = lampCenterRef.current;
      const ropeGlowEl = ropeGlowRef.current;
      const acornGlowEl = acornHandleGlowRef.current;

      if (lightsOnRef.current) {
        if (arrowEl) {
          arrowEl.style.opacity = '0';
        }
        if (ropeGlowEl) {
          ropeGlowEl.style.opacity = '1';
        }
        if (acornGlowEl) {
          acornGlowEl.style.opacity = '0.95';
        }
      } else {
        const beamRadius = window.innerWidth < 640 ? 213 : 305;

        let distToArrow = Infinity;
        if (arrowEl) {
          const r = arrowEl.getBoundingClientRect();
          distToArrow = Math.hypot(current.x - (r.left + r.width / 2), current.y - (r.top + r.height / 2));
        }

        let distToRope = Infinity;
        if (ropeEl) {
          const r = ropeEl.getBoundingClientRect();
          distToRope = Math.hypot(current.x - (r.left + r.width / 2), current.y - (r.top + r.height / 2));
        }

        let distToLamp = Infinity;
        if (lampEl) {
          const r = lampEl.getBoundingClientRect();
          distToLamp = Math.hypot(current.x - (r.left + r.width / 2), current.y - (r.top + r.height / 2));
        }

        const minDist = Math.min(distToArrow, distToRope, distToLamp);

        // Arrow stays strictly invisible (0) in the dark outside the illuminated torch cone
        const arrowIllum = hasMoved
          ? 1 - smoothstep(beamRadius * 0.36, beamRadius * 0.74, minDist)
          : 0;
        if (arrowEl) {
          arrowEl.style.opacity = arrowIllum.toFixed(3);
          arrowEl.style.filter = `drop-shadow(0 0 ${Math.round(8 + arrowIllum * 12)}px rgba(251, 191, 36, ${(arrowIllum * 0.85).toFixed(2)}))`;
        }

        // Rope & acorn glow blooms warmly as the flashlight beam washes over the rope
        const ropeIllum = 1 - smoothstep(beamRadius * 0.35, beamRadius * 0.9, Math.min(distToRope, distToLamp));
        if (ropeGlowEl) {
          ropeGlowEl.style.opacity = (0.2 + ropeIllum * 0.8).toFixed(3);
        }
        if (acornGlowEl) {
          acornGlowEl.style.opacity = (0.24 + ropeIllum * 0.76).toFixed(3);
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  const emitLightsOn = () => {
    if (lightsOn || triggeredRef.current) return;
    triggeredRef.current = true;
    const rect = lampCenterRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    onPullComplete(origin);
  };

  // Tactile click fallback: physically pulls the chain down together, clicks, and springs back
  const handleTapPull = () => {
    if (lightsOn || triggeredRef.current || isClicking) return;
    setIsClicking(true);
    void animate(pullY, 36, {
      duration: 0.24,
      ease: [0.32, 0, 0.67, 0],
      onComplete: () => {
        emitLightsOn();
        void animate(pullY, 0, {
          type: 'spring',
          stiffness: 320,
          damping: 22,
          onComplete: () => setIsClicking(false),
        });
      },
    });
  };

  return (
    <div className="relative z-35 flex flex-col items-center py-3 select-none sm:py-4">
      {/* Vintage Ceiling Lamp Fixture & Warm Filament Bulb */}
      <div ref={lampCenterRef} className="relative flex flex-col items-center">
        {/* Soft warm halo right at the vintage bulb */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            opacity: lightsOn ? 1 : 0.22,
            scale: lightsOn ? 1.15 : 0.85,
          }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none absolute top-4 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.75)_0%,rgba(245,158,11,0.35)_42%,transparent_72%)] blur-md ${
            !lightsOn ? 'animate-rope-flicker' : ''
          }`}
        />

        {/* Brass ceiling canopy & lamp shade */}
        <div className="relative z-10 h-2.5 w-14 rounded-t-full border border-amber-300/35 bg-gradient-to-b from-[#7a5723] to-[#3a2810] shadow-md" />
        <div className="relative z-10 h-4 w-20 rounded-t-[100%] border-x border-t border-amber-300/40 bg-gradient-to-b from-[#4d3515] via-[#2b1d0b] to-[#1a1208] shadow-lg" />

        {/* Glass filament bulb tucked under the shade */}
        <div
          className={`relative z-10 -mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-1000 ${
            lightsOn
              ? 'border-amber-100/90 bg-[radial-gradient(circle_at_50%_40%,#fffbeb_0%,#fde68a_45%,#f59e0b_100%)] shadow-[0_0_32px_rgba(251,191,36,0.95)]'
              : 'animate-rope-flicker border-amber-200/35 bg-gradient-to-b from-[#2b241b] to-[#13100d] shadow-[0_0_14px_rgba(251,191,36,0.28)]'
          }`}
        >
          {/* Glowing tungsten filament */}
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M9 17 V11 C9 8.5 11 7 12 9 C13 7 15 8.5 15 11 V17"
              fill="none"
              stroke={lightsOn ? '#ffffff' : '#fbbf24'}
              strokeWidth={lightsOn ? '2' : '1.4'}
              strokeLinecap="round"
              opacity={lightsOn ? 1 : 0.72}
            />
          </svg>
        </div>
      </div>

      {/* Unified Pull-Chain Assembly + Light-Reactive Curving Golden Arrow */}
      <div className="relative flex flex-col items-center">
        {/* Shifted-up Curving Golden Arrow pointing to the rope — invisible in darkness, visible under torch light */}
        <div
          ref={arrowContainerRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute -top-10 right-full mr-2.5 h-24 w-24 sm:-top-11 sm:mr-4 sm:h-28 sm:w-28"
        >
          <svg
            viewBox="0 0 110 110"
            className="animate-arrow-beckon h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient id={arrowGradId} x1="16" y1="12" x2="96" y2="76" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.45" />
                <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#fef3c7" stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Soft golden outer glow stroke */}
            <path
              d="M 20 12 C 14 50, 44 76, 92 74"
              stroke="rgba(251, 191, 36, 0.38)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M 80 65 L 94 74 L 80 83"
              stroke="rgba(251, 191, 36, 0.38)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Crisp luminous golden curving arrow */}
            <path
              d="M 20 12 C 14 50, 44 76, 92 74"
              stroke={`url(#${arrowGradId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M 80 65 L 94 74 L 80 83"
              stroke="#fef3c7"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Swaying Pull-Chain Assembly (flickers before pulling, glows constantly once pulled) */}
        <div
          ref={ropeAssemblyRef}
          className={!lightsOn ? 'animate-rope-sway flex flex-col items-center' : 'flex flex-col items-center'}
        >
          <div className={`relative flex flex-col items-center ${!lightsOn ? 'animate-rope-flicker' : ''}`}>
            {/* Ambient warm golden glow column behind the pull chain & handle */}
            <div
              ref={ropeGlowRef}
              aria-hidden="true"
              style={{ opacity: 0.2 }}
              className="pointer-events-none absolute -top-2 left-1/2 h-32 w-12 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(254,243,199,0.6)_0%,rgba(251,191,36,0.36)_42%,transparent_75%)] blur-md"
            />

            {/* Continuous Beaded Brass Pull Chain anchored at y=0, height grows 1:1 with pullY */}
            <motion.div
              style={{ height: chainHeight }}
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 left-1/2 w-1.5 -translate-x-1/2 overflow-hidden rounded-full transition-shadow duration-700 ${
                lightsOn
                  ? 'shadow-[0_0_18px_rgba(253,224,138,0.9),0_0_36px_rgba(245,158,11,0.55)]'
                  : 'shadow-[0_0_14px_rgba(251,191,36,0.65),0_0_28px_rgba(245,158,11,0.35)]'
              }`}
            >
              <div
                className={`h-full w-full transition-colors duration-1000 ${
                  lightsOn
                    ? 'bg-[repeating-linear-gradient(180deg,#fffbeb_0px,#fde68a_4px,#92400e_4px,#92400e_6px)]'
                    : 'bg-[repeating-linear-gradient(180deg,#fde68a_0px,#f59e0b_4px,#5c3a12_4px,#5c3a12_6px)]'
                }`}
              />
            </motion.div>

            {/* Draggable Brass Acorn Pull Handle welded to the bottom of the chain */}
            <motion.button
              type="button"
              drag={!lightsOn ? 'y' : false}
              dragConstraints={{ top: 0, bottom: MAX_PULL_PX }}
              dragElastic={0.08}
              dragMomentum={false}
              style={{ y: pullY, marginTop: `${BASE_CHAIN_LENGTH - 2}px` }}
              onDrag={(_event, info) => {
                if (lightsOn) return;
                const clamped = Math.max(0, Math.min(MAX_PULL_PX, info.offset.y));
                setIsPulledPastThreshold(clamped >= TRIGGER_PULL_PX);
              }}
              onDragEnd={(_event, info) => {
                const pulledEnough = info.offset.y >= TRIGGER_PULL_PX;
                setIsPulledPastThreshold(false);
                void animate(pullY, 0, {
                  type: 'spring',
                  stiffness: 340,
                  damping: 22,
                });
                if (!lightsOn && pulledEnough) {
                  emitLightsOn();
                }
              }}
              onClick={handleTapPull}
              aria-label={lightsOn ? (activatedLabel || 'Lamp is lit') : prompt}
              className={`group relative z-10 flex touch-none flex-col items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-4 focus-visible:ring-offset-[#05060b] ${
                lightsOn ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              {/* Light-reactive warm golden halo around the acorn handle */}
              <span
                ref={acornHandleGlowRef}
                aria-hidden="true"
                style={{ opacity: 0.24 }}
                className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.7)_0%,rgba(251,191,36,0.4)_48%,transparent_75%)] blur-md"
              />

              {/* Stretch-reactive ember glow as the user pulls */}
              <motion.span
                aria-hidden="true"
                style={{ opacity: lightsOn ? 0.78 : filamentStretchOpacity }}
                className="pointer-events-none absolute -inset-3 rounded-full bg-amber-400/45 blur-lg"
              />

              {/* Brass collar ring */}
              <div
                className={`relative h-2.5 w-3.5 rounded-t-sm border-x border-t transition-colors duration-700 ${
                  lightsOn
                    ? 'border-amber-100/90 bg-amber-200'
                    : 'border-amber-200/70 bg-[#b37e2e]'
                }`}
              />

              {/* Turned brass bell-pull acorn weight */}
              <div
                className={`relative flex h-9 w-7 items-center justify-center rounded-b-full rounded-t-md border transition-all duration-700 ${
                  lightsOn
                    ? 'border-amber-100/95 bg-gradient-to-b from-amber-100 via-amber-300 to-amber-500 shadow-[0_0_28px_rgba(253,224,138,0.95)]'
                    : 'border-amber-200/80 bg-gradient-to-b from-[#cfa04f] via-[#8c5e1c] to-[#3f280a] shadow-[0_0_18px_rgba(251,191,36,0.55),0_6px_16px_rgba(0,0,0,0.65)] group-hover:border-amber-100 group-hover:shadow-[0_0_24px_rgba(253,224,138,0.8)]'
                }`}
              >
                <span className="h-4 w-1 rounded-full bg-amber-100/65" aria-hidden="true" />
              </div>

              {/* Soft silk tassel threads attached smoothly */}
              <div
                className={`flex gap-0.5 pt-0.5 ${
                  lightsOn
                    ? 'drop-shadow-[0_0_12px_rgba(253,224,138,0.9)]'
                    : 'drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                }`}
                aria-hidden="true"
              >
                <span className={`h-3.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-200' : 'bg-amber-400/85'}`} />
                <span className={`h-4.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-100' : 'bg-amber-300/95'}`} />
                <span className={`h-3.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-200' : 'bg-amber-400/85'}`} />
              </div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Clear human-readable guidance before lights are turned on */}
      {!lightsOn && (
        <p className="mt-4 text-center font-sans text-xs tracking-[0.16em] uppercase text-amber-100/80 transition-colors duration-1000">
          {isPulledPastThreshold
            ? 'Release to turn the lights on'
            : `${prompt} (pull down or tap)`}
        </p>
      )}
    </div>
  );
}
