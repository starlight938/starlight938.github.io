import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface FlashlightOverlayProps {
  lightsOn: boolean;
  revealOrigin: { x: number; y: number } | null;
}

export function FlashlightOverlay({ lightsOn, revealOrigin }: FlashlightOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });

  const lightsOnRef = useRef(lightsOn);
  const revealOriginRef = useRef(revealOrigin);
  const revealStartTimeRef = useRef<number | null>(null);

  const [hasMovedPointer, setHasMovedPointer] = useState(false);
  const [revealFinished, setRevealFinished] = useState(false);

  useEffect(() => {
    lightsOnRef.current = lightsOn;
    revealOriginRef.current = revealOrigin;

    if (lightsOn) {
      revealStartTimeRef.current = performance.now();
      setRevealFinished(false);
    } else {
      revealStartTimeRef.current = null;
      setRevealFinished(false);
    }
  }, [lightsOn, revealOrigin]);

  useEffect(() => {
    const headlineEl = document.getElementById('timer-headline');
    const headlineRect = headlineEl?.getBoundingClientRect();
    const initX = window.innerWidth * 0.5;
    const initY = headlineRect
      ? Math.round(headlineRect.top + headlineRect.height * 0.65)
      : Math.round(Math.min(110, window.innerHeight * 0.14));
    targetRef.current = { x: initX, y: initY };
    currentRef.current = { x: initX, y: initY };

    const updatePosition = (x: number, y: number) => {
      targetRef.current = { x, y };
      setHasMovedPointer(true);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePosition(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePosition(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePosition(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });

    let frameId = 0;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Cinematic 3.4 second expanding warmth curve from the lamp rope center
    const REVEAL_DURATION_MS = prefersReducedMotion ? 700 : 3400;

    const easeInOutQuart = (t: number) =>
      t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

    const tick = (now: number) => {
      const ease = prefersReducedMotion ? 1 : 0.22;
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * ease;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * ease;

      if (overlayRef.current) {
        if (!lightsOnRef.current) {
          // Darkness Mode: cursor acts as soft flashlight beam
          const x = Math.round(currentRef.current.x);
          const y = Math.round(currentRef.current.y);
          const radius = window.innerWidth < 640 ? 213 : 305;
          overlayRef.current.style.opacity = '1';
          overlayRef.current.style.background = `radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(253, 224, 138, 0.06) 0%, rgba(12, 14, 24, 0.18) 46%, rgba(4, 5, 10, 0.95) 80%, rgba(3, 4, 8, 0.992) 100%)`;
        } else if (revealStartTimeRef.current !== null) {
          // Cinematic Vintage Lamp Reveal: expands slowly from the rope center outward
          const elapsed = now - revealStartTimeRef.current;
          const rawT = Math.min(1, elapsed / REVEAL_DURATION_MS);
          const eased = easeInOutQuart(rawT);

          const origin = revealOriginRef.current ?? {
            x: window.innerWidth * 0.5,
            y: window.innerHeight * 0.5,
          };

          // Calculate distance to farthest screen corner so light covers 100% of viewport
          const maxDist = Math.hypot(
            Math.max(origin.x, window.innerWidth - origin.x),
            Math.max(origin.y, window.innerHeight - origin.y)
          );

          // Start from a small warm glow around the lamp bulb (90px) and pour outward
          const innerRadius = 90 + eased * (maxDist * 1.18);
          const outerRadius = innerRadius + 240 + eased * 220;
          const rimAlpha = Math.max(0, 0.28 * (1 - rawT * 0.65));
          const darknessAlpha = Math.max(0, 0.985 * (1 - Math.pow(rawT, 1.8)));

          overlayRef.current.style.opacity = String(Math.max(0, 1 - Math.max(0, (rawT - 0.82) / 0.18)));
          overlayRef.current.style.background = `radial-gradient(circle at ${Math.round(origin.x)}px ${Math.round(origin.y)}px, rgba(254, 243, 199, 0) 0px, rgba(253, 224, 138, ${rimAlpha * 0.4}) ${Math.round(innerRadius * 0.72)}px, rgba(245, 158, 11, ${rimAlpha}) ${Math.round(innerRadius)}px, rgba(4, 5, 10, ${darknessAlpha}) ${Math.round(outerRadius)}px)`;

          if (rawT >= 1) {
            revealStartTimeRef.current = null;
            setRevealFinished(true);
          }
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

  const bloomX = revealOrigin ? `${revealOrigin.x}px` : '50%';
  const bloomY = revealOrigin ? `${revealOrigin.y}px` : '50%';

  return (
    <>
      {(!lightsOn || !revealFinished) && (
        <div
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30"
        >
          {/* Subtle guiding whisper before first pointer sweep */}
          <AnimatePresence>
            {!lightsOn && !hasMovedPointer && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="pointer-events-none fixed inset-x-0 bottom-8 flex justify-center px-16 md:px-6"
              >
                <p className="text-center font-sans text-xs tracking-[0.2em] uppercase text-amber-200/75">
                  Sweep your cursor or finger to guide the light
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Slow golden candlelight wave blooming outward from the lamp */}
      <AnimatePresence>
        {lightsOn && revealOrigin && (
          <motion.div
            key="light-bloom"
            initial={{ opacity: 0.9, scale: 0.04 }}
            animate={{ opacity: 0, scale: 3.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3.4, ease: [0.22, 1, 0.36, 1] }}
            style={{
              left: bloomX,
              top: bloomY,
              transformOrigin: 'center center',
            }}
            aria-hidden="true"
            className="pointer-events-none fixed z-40 h-[100vmax] w-[100vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.72)_0%,rgba(245,158,11,0.34)_32%,rgba(217,119,6,0.12)_58%,transparent_76%)]"
          />
        )}
      </AnimatePresence>
    </>
  );
}
