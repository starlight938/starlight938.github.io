import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';

interface LightPullRopeProps {
  lightsOn: boolean;
  prompt: string;
  activatedLabel: string;
  onPullComplete: (origin: { x: number; y: number }) => void;
}

const BASE_CHAIN_LENGTH = 88;
const MAX_PULL_PX = 64;
const TRIGGER_PULL_PX = 28;

export function LightPullRope({
  lightsOn,
  prompt,
  activatedLabel,
  onPullComplete,
}: LightPullRopeProps) {
  const pullY = useMotionValue(0);
  const [isPulledPastThreshold, setIsPulledPastThreshold] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const lampCenterRef = useRef<HTMLDivElement | null>(null);
  const triggeredRef = useRef(false);

  // Sync cord length 1:1 with handle displacement so the chain & handle NEVER split apart
  const chainHeight = useTransform(pullY, (y) => BASE_CHAIN_LENGTH + Math.max(0, y));
  const filamentStretchOpacity = useTransform(pullY, [0, TRIGGER_PULL_PX, MAX_PULL_PX], [0.22, 0.75, 1]);

  useEffect(() => {
    if (!lightsOn) {
      triggeredRef.current = false;
      setIsPulledPastThreshold(false);
      setIsClicking(false);
      pullY.set(0);
    }
  }, [lightsOn, pullY]);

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
    void animate(pullY, 38, {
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
    <div className="relative z-35 flex flex-col items-center py-6 select-none">
      {/* Vintage Ceiling Lamp Fixture & Warm Filament Bulb */}
      <div ref={lampCenterRef} className="relative flex flex-col items-center">
        {/* Soft warm halo right at the vintage bulb when lit */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            opacity: lightsOn ? 1 : 0.12,
            scale: lightsOn ? 1.15 : 0.85,
          }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute top-4 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.75)_0%,rgba(245,158,11,0.35)_42%,transparent_72%)] blur-md"
        />

        {/* Brass ceiling canopy & lamp shade */}
        <div className="relative z-10 h-2.5 w-14 rounded-t-full border border-amber-300/35 bg-gradient-to-b from-[#7a5723] to-[#3a2810] shadow-md" />
        <div className="relative z-10 h-4 w-20 rounded-t-[100%] border-x border-t border-amber-300/40 bg-gradient-to-b from-[#4d3515] via-[#2b1d0b] to-[#1a1208] shadow-lg" />

        {/* Glass filament bulb tucked under the shade */}
        <div
          className={`relative z-10 -mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-1000 ${
            lightsOn
              ? 'border-amber-100/90 bg-[radial-gradient(circle_at_50%_40%,#fffbeb_0%,#fde68a_45%,#f59e0b_100%)] shadow-[0_0_32px_rgba(251,191,36,0.95)]'
              : 'border-amber-200/25 bg-gradient-to-b from-[#2b241b] to-[#13100d]'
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
              opacity={lightsOn ? 1 : 0.45}
            />
          </svg>
        </div>
      </div>

      {/* Unified Pull-Chain Assembly (Sways as one cohesive piece before lights turn on) */}
      <div className={!lightsOn ? 'animate-rope-sway flex flex-col items-center' : 'flex flex-col items-center'}>
        <div className="relative flex flex-col items-center">
          {/* Continuous Beaded Brass Pull Chain anchored at y=0, height grows 1:1 with pullY */}
          <motion.div
            style={{ height: chainHeight }}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 w-1.5 -translate-x-1/2 overflow-hidden rounded-full"
          >
            <div
              className={`h-full w-full transition-colors duration-1000 ${
                lightsOn
                  ? 'bg-[repeating-linear-gradient(180deg,#fde68a_0px,#fde68a_4px,#92400e_4px,#92400e_6px)] shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                  : 'bg-[repeating-linear-gradient(180deg,#d6a85a_0px,#d6a85a_4px,#452c10_4px,#452c10_6px)]'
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
            className={`group relative z-10 flex flex-col items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-4 focus-visible:ring-offset-[#05060b] ${
              lightsOn ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            {/* Subtle warm ember glow so she can spot the pull handle in darkness */}
            <motion.span
              aria-hidden="true"
              style={{ opacity: lightsOn ? 0.65 : filamentStretchOpacity }}
              className="pointer-events-none absolute -inset-3 rounded-full bg-amber-400/35 blur-lg"
            />

            {/* Brass collar ring */}
            <div
              className={`relative h-2.5 w-3.5 rounded-t-sm border-x border-t transition-colors duration-700 ${
                lightsOn
                  ? 'border-amber-100/70 bg-amber-300'
                  : 'border-amber-300/50 bg-[#8d6326]'
              }`}
            />

            {/* Turned brass bell-pull acorn weight */}
            <div
              className={`relative flex h-9 w-7 items-center justify-center rounded-b-full rounded-t-md border transition-all duration-700 ${
                lightsOn
                  ? 'border-amber-100/80 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
                  : 'border-amber-300/60 bg-gradient-to-b from-[#8f6629] via-[#563a13] to-[#281a08] shadow-[0_6px_16px_rgba(0,0,0,0.65)] group-hover:border-amber-200'
              }`}
            >
              <span className="h-4 w-1 rounded-full bg-amber-100/45" aria-hidden="true" />
            </div>

            {/* Soft silk tassel threads attached smoothly */}
            <div className="flex gap-0.5 pt-0.5" aria-hidden="true">
              <span className={`h-3.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-300' : 'bg-amber-500/70'}`} />
              <span className={`h-4.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-200' : 'bg-amber-400/80'}`} />
              <span className={`h-3.5 w-0.5 rounded-full ${lightsOn ? 'bg-amber-300' : 'bg-amber-500/70'}`} />
            </div>
          </motion.button>
        </div>
      </div>

      {/* Clear human-readable guidance before lights are turned on */}
      {!lightsOn && (
        <p className="mt-5 text-center font-sans text-xs tracking-[0.16em] uppercase text-amber-100/80 transition-colors duration-1000">
          {isPulledPastThreshold
            ? 'Release to turn the lights on'
            : `${prompt} (pull down or tap)`}
        </p>
      )}
    </div>
  );
}
