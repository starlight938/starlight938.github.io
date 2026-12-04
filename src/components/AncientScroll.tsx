import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { ElapsedTime, ProposalConfig } from '../types/proposal';
import { interpolateLetterTokens } from '../data/defaultProposal';

interface AncientScrollProps {
  config: ProposalConfig;
  elapsed: ElapsedTime;
  lightsOn: boolean;
  isOpened: boolean;
  onUnseal: () => void;
  onRefold: () => void;
}

const DELIBERATE_TUG_PX = 54;
const MAX_PULL_PX = 90;
const CLOSED_ROLL_HEIGHT = 108;

function renderParagraphWithHighlights(paragraph: string, elapsed: ElapsedTime) {
  const dayPhrase = `${elapsed.days} days`;
  const hourPhrase = `${elapsed.hours} hours`;
  const parts = paragraph.split(new RegExp(`(${dayPhrase}|${hourPhrase})`, 'gi'));

  return parts.map((part, idx) => {
    const lower = part.toLowerCase();
    if (lower === dayPhrase.toLowerCase() || lower === hourPhrase.toLowerCase()) {
      return (
        <span
          key={idx}
          className="font-semibold text-[#8c2d19] underline decoration-amber-700/35 underline-offset-4"
        >
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function AncientScroll({
  config,
  elapsed,
  lightsOn: _lightsOn,
  isOpened,
  onUnseal,
  onRefold,
}: AncientScrollProps) {
  const articleRef = useRef<HTMLElement | null>(null);
  const [contentHeight, setContentHeight] = useState(640);
  const [isSettledOpen, setIsSettledOpen] = useState(isOpened);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAmount, setDragAmount] = useState(0);
  const [tapHintVisible, setTapHintVisible] = useState(false);

  const pointerStartYRef = useRef<number | null>(null);
  const maxDragDuringPressRef = useRef(0);
  const unsealedThisPressRef = useRef(false);
  const tapHintTimerRef = useRef<number | null>(null);

  // Unified physics motion values:
  // 1) pullY tracks the user's real-time physical tug on the ribbon tag (0 -> MAX_PULL_PX)
  // 2) unrollProgress tracks the scroll's physical unwrap & unroll (0 = closed, 1 = open)
  const pullY = useMotionValue(0);
  const unrollProgress = useMotionValue(isOpened ? 1 : 0);

  // Measure the full unstretched editorial letter height continuously
  useLayoutEffect(() => {
    const el = articleRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      if (h > CLOSED_ROLL_HEIGHT) {
        setContentHeight(h);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [config.letterBody, config.scrollTitle]);

  // Synchronize unrollProgress with isOpened state immediately (0ms delay)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isOpened) {
      if (articleRef.current && articleRef.current.offsetHeight > CLOSED_ROLL_HEIGHT) {
        setContentHeight(articleRef.current.offsetHeight);
      }
      setTapHintVisible(false);
      setIsSettledOpen(false);
      const controls = animate(unrollProgress, 1, {
        duration: prefersReducedMotion ? 0.15 : 3.2,
        ease: [0.37, 0, 0.2, 1],
        onComplete: () => {
          setIsSettledOpen(true);
        },
      });
      return () => controls.stop();
    } else {
      if (articleRef.current && articleRef.current.offsetHeight > CLOSED_ROLL_HEIGHT) {
        setContentHeight(articleRef.current.offsetHeight);
      }
      setIsSettledOpen(false);
      pullY.set(0);
      setDragAmount(0);
      setIsDragging(false);
      const controls = animate(unrollProgress, 0, {
        duration: prefersReducedMotion ? 0.12 : 1.8,
        ease: [0.4, 0, 0.2, 1],
      });
      return () => controls.stop();
    }
  }, [isOpened, pullY, unrollProgress]);

  useEffect(() => {
    return () => {
      if (tapHintTimerRef.current) window.clearTimeout(tapHintTimerRef.current);
    };
  }, []);

  // Phase-locked transforms driven by unrollProgress (0 -> 1):
  // Phase 1 (0 -> 0.38): wax seal & crimson ribbon gently untie and part outward
  // Phase 2 (0.14 -> 1.0): parchment calmly unrolls downward
  const visibleHeight = useTransform(
    unrollProgress,
    [0, 0.14, 1],
    [CLOSED_ROLL_HEIGHT, CLOSED_ROLL_HEIGHT + 24, contentHeight]
  );
  const letterOpacity = useTransform(unrollProgress, [0.16, 0.48], [0, 1]);
  const closedRollShadingOpacity = useTransform(unrollProgress, [0.08, 0.42], [1, 0]);
  const bottomCurlShadowOpacity = useTransform(unrollProgress, [0, 0.65, 1], [0.5, 0.35, 0.14]);

  // Coiled paper cylinder around bottom rod unwinds thinner as paper spreads out
  const coiledRollHeight = useTransform(unrollProgress, [0.12, 1], [34, 10]);
  const bottomRodRotate = useTransform(unrollProgress, [0.12, 1], [0, 720]);

  // Satin wrap bands part smoothly outward right as the scroll unties
  const leftRibbonX = useTransform(unrollProgress, [0.04, 0.38], [0, -140]);
  const rightRibbonX = useTransform(unrollProgress, [0.04, 0.38], [0, 140]);
  const ribbonWrapOpacity = useTransform(unrollProgress, [0.06, 0.36], [1, 0]);

  // Center sash, wax seal, and attached pull-tag assembly unseal & fall gently out of the way
  const sealWrapOpacity = useTransform(unrollProgress, [0, 0.32], [1, 0]);
  const sealUnrollScale = useTransform(unrollProgress, [0, 0.32], [1, 0.82]);
  const sealPullShift = useTransform(pullY, [0, DELIBERATE_TUG_PX], [0, 3]);
  const sealPullRotate = useTransform(pullY, [0, DELIBERATE_TUG_PX], [0, -7]);

  // Crimson satin ribbon tail physically anchored under the wax seal knot (0 gap)
  const ribbonTailHeight = useTransform(pullY, (y) => 46 + Math.max(0, y));
  const tugTensionProgress = useTransform(pullY, [0, DELIBERATE_TUG_PX], [0, 1]);

  const showTapHintBriefly = () => {
    setTapHintVisible(true);
    if (tapHintTimerRef.current) window.clearTimeout(tapHintTimerRef.current);
    tapHintTimerRef.current = window.setTimeout(() => {
      setTapHintVisible(false);
    }, 2000);
  };

  const triggerImmediateUnseal = () => {
    if (isOpened) return;
    setIsDragging(false);
    setTapHintVisible(false);
    onUnseal();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isOpened) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartYRef.current = e.clientY;
    maxDragDuringPressRef.current = 0;
    unsealedThisPressRef.current = false;
    setIsDragging(true);
    setTapHintVisible(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isOpened || pointerStartYRef.current === null || unsealedThisPressRef.current) return;
    const rawDelta = e.clientY - pointerStartYRef.current;
    const clamped = Math.max(0, Math.min(MAX_PULL_PX, rawDelta));
    maxDragDuringPressRef.current = Math.max(maxDragDuringPressRef.current, clamped);
    pullY.set(clamped);
    setDragAmount(clamped);

    // Clear, deliberate tug crosses DELIBERATE_TUG_PX -> immediately untie & unroll (0ms delay)
    if (clamped >= DELIBERATE_TUG_PX) {
      unsealedThisPressRef.current = true;
      pointerStartYRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      triggerImmediateUnseal();
    }
  };

  const finishIncompletePull = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerStartYRef.current === null && !isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerStartYRef.current = null;
    setIsDragging(false);

    if (unsealedThisPressRef.current || isOpened) return;

    const wasLightTap = maxDragDuringPressRef.current < 14;
    if (wasLightTap) {
      // Tactile nudge downward so she immediately understands it requires a real downward tug
      void animate(pullY, [0, 14, 0], {
        duration: 0.34,
        ease: [0.22, 1, 0.36, 1],
      });
      showTapHintBriefly();
    } else {
      void animate(pullY, 0, {
        type: 'spring',
        stiffness: 420,
        damping: 26,
      });
      showTapHintBriefly();
    }
    setDragAmount(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (isOpened) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      void animate(pullY, DELIBERATE_TUG_PX + 4, {
        duration: 0.22,
        ease: [0.32, 0, 0.67, 0],
        onComplete: triggerImmediateUnseal,
      });
    }
  };

  const interpolatedBody = interpolateLetterTokens(config.letterBody, elapsed, config);
  const paragraphs = interpolatedBody
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const tagLabel = tapHintVisible
    ? 'Hold & drag down firmly'
    : dragAmount >= 12
      ? 'Keep pulling down...'
      : config.scrollTagPrompt;

  return (
    <section
      aria-label="Sealed scroll"
      className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-10 sm:px-8 sm:py-14"
    >
      <div className="w-full max-w-2xl">
        {/* Top Stationary Wooden & Brass Scroll Rod */}
        <div className="relative z-30 flex items-center justify-center">
          <div className="scroll-cap h-8 w-5 rounded-l-full border border-amber-200/35 shadow-md" />
          <div className="h-6 w-2 rounded-l-sm bg-[#2b1a0e] shadow-inner" />
          <div className="scroll-rod h-6 flex-1 rounded-sm border-y border-amber-200/20 shadow-xl" />
          <div className="h-6 w-2 rounded-r-sm bg-[#2b1a0e] shadow-inner" />
          <div className="scroll-cap h-8 w-5 rounded-r-full border border-amber-200/35 shadow-md" />
        </div>

        {/* Parchment Unrolling Sheet + Moving Bottom Coiled Cylinder */}
        <div className="relative mx-3 sm:mx-5">
          <motion.div
            style={{ height: isSettledOpen ? 'auto' : visibleHeight }}
            className="parchment-surface relative overflow-hidden border-x border-amber-950/45"
          >
            {/* Subtle shadow cast beneath top wooden dowel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-9 bg-gradient-to-b from-[#69421d]/30 to-transparent"
            />

            {/* Full-scale crisp editorial letter anchored at top: 0 (zero text squishing) */}
            <motion.article
              ref={articleRef}
              style={{ opacity: letterOpacity }}
              aria-hidden={!isOpened}
              className="relative px-6 pt-10 pb-14 text-[#261c15] sm:px-12 sm:pt-14 sm:pb-16"
            >
              <header className="relative border-b border-amber-900/20 pb-6">
                <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-xs tracking-[0.18em] uppercase text-[#755336]">
                  <span>For {config.recipientName}</span>
                  <span className="font-mono tabular-nums">Day {elapsed.days}</span>
                </div>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#2b1a10] sm:text-4xl"
                >
                  {config.scrollTitle}
                </h2>
              </header>

              <div className="relative mt-8 space-y-6 font-serif text-lg leading-[1.82] text-[#2c2119] sm:text-[1.22rem]">
                {paragraphs.map((paragraph, index) => {
                  const isPostscript = /^p\.?s\.?/i.test(paragraph);
                  return (
                    <p
                      key={index}
                      className={
                        index === 0
                          ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-[0.82] first-letter:text-[#8c2d19]'
                          : isPostscript
                            ? 'border-t border-amber-900/15 pt-5 font-serif text-base italic text-[#5b3f28] sm:text-[1.06rem]'
                            : ''
                      }
                    >
                      {renderParagraphWithHighlights(paragraph, elapsed)}
                    </p>
                  );
                })}
              </div>

              <footer className="relative mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-amber-900/15 pt-6">
                <button
                  type="button"
                  onClick={onRefold}
                  tabIndex={isOpened ? 0 : -1}
                  className="font-sans text-xs tracking-[0.14em] uppercase text-[#7b5839] underline decoration-amber-800/30 underline-offset-4 transition-colors hover:text-[#3d2614] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
                >
                  Roll scroll back up
                </button>

                <div className="text-right">
                  <p className="font-serif text-base italic text-[#6d4e34]">Always honestly,</p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-[#2b1a10]">
                    {config.senderName}
                  </p>
                </div>
              </footer>
            </motion.article>

            {/* Curved shadow right above the bottom rolling cylinder */}
            <motion.div
              style={{ opacity: bottomCurlShadowOpacity }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-[#5d3a1a]/55 via-[#8e5f30]/20 to-transparent"
            />

            {/* Cylindrical Closed-Roll Shading (dissolves cleanly as sheet unwraps) */}
            <motion.div
              style={{ opacity: closedRollShadingOpacity }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(92,58,24,0.48)_0%,rgba(248,240,223,0.16)_24%,rgba(255,252,244,0.42)_48%,rgba(164,116,66,0.24)_76%,rgba(80,48,18,0.58)_100%)]"
            />

            {/* Crimson Satin Ribbon Bands hugging the rolled parchment (slide apart as unwrap starts) */}
            <motion.div
              style={{ x: leftRibbonX, opacity: ribbonWrapOpacity }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-1/2 z-20 w-5 border-l border-amber-300/35 bg-gradient-to-r from-[#5a0f1d] via-[#9e1c34] to-[#791426] shadow-[0_0_14px_rgba(0,0,0,0.35)]"
            />
            <motion.div
              style={{ x: rightRibbonX, opacity: ribbonWrapOpacity }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-5 border-r border-amber-300/35 bg-gradient-to-l from-[#5a0f1d] via-[#9e1c34] to-[#791426] shadow-[0_0_14px_rgba(0,0,0,0.35)]"
            />
          </motion.div>

          {/* Moving Bottom Coiled Paper Drum + Rotating Wooden Scroll Rod */}
          <div className="relative z-30 -mx-3 sm:-mx-5">
            {/* Coiled paper roll bulge that visibly unwinds thinner as the sheet opens */}
            <motion.div
              style={{ height: coiledRollHeight }}
              aria-hidden="true"
              className="relative mx-3 border-x border-amber-950/45 bg-[linear-gradient(180deg,#efe0c2_0%,#d4af77_46%,#916232_84%,#5b3818_100%)] shadow-[inset_0_5px_12px_rgba(255,250,240,0.55),0_6px_18px_rgba(0,0,0,0.45)] sm:mx-5"
            >
              {/* Subtle coiled spiral edge rings visible at left & right margins */}
              <div className="pointer-events-none absolute inset-y-0 left-1 w-2 border-r border-amber-950/20 bg-gradient-to-r from-[#7c5328]/45 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-1 w-2 border-l border-amber-950/20 bg-gradient-to-l from-[#7c5328]/45 to-transparent" />
            </motion.div>

            {/* Bottom Wooden Scroll Rod with Synchronized Rotating Brass End-Caps */}
            <div className="relative flex items-center justify-center">
              <motion.div
                style={{ rotate: bottomRodRotate }}
                className="scroll-cap h-8 w-5 rounded-l-full border border-amber-200/35 shadow-md"
              />
              <div className="h-6 w-2 rounded-l-sm bg-[#2b1a0e] shadow-inner" />
              <div className="scroll-rod h-6 flex-1 rounded-sm border-y border-amber-200/20 shadow-2xl" />
              <div className="h-6 w-2 rounded-r-sm bg-[#2b1a0e] shadow-inner" />
              <motion.div
                style={{ rotate: bottomRodRotate }}
                className="scroll-cap h-8 w-5 rounded-r-full border border-amber-200/35 shadow-md"
              />
            </div>

            {/* Unified Ribbon Sash + Wax Seal Knot + Physically Attached Pull-Tag */}
            <motion.div
              style={{
                opacity: sealWrapOpacity,
                pointerEvents: isOpened ? 'none' : 'auto',
              }}
              className="relative z-40 flex flex-col items-center"
            >
              {/* Crimson Wax Seal sitting squarely over the bottom ribbon wrap & rod seam */}
              <motion.div
                style={{
                  scale: sealUnrollScale,
                  y: sealPullShift,
                  rotate: sealPullRotate,
                }}
                aria-hidden="true"
                className="pointer-events-none relative -mt-12 z-20 flex flex-col items-center"
              >
                {/* Ribbon bridge tucking straight under the seal from the scroll cylinder */}
                <div className="h-4 w-9 border-x border-amber-300/40 bg-gradient-to-r from-[#651020] via-[#a31d36] to-[#651020] shadow-md" />

                {/* Embossed Wax Seal */}
                <div className="-mt-2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#d4576d]/75 bg-[radial-gradient(circle_at_35%_30%,#cb2e4b_0%,#891328_64%,#4d0915_100%)] text-amber-100 shadow-[0_8px_22px_rgba(32,4,10,0.7)]">
                  <span className="font-serif text-xl leading-none select-none">❦</span>
                </div>
              </motion.div>

              {/* Continuous Crimson Satin Ribbon Tail + Clamped Pull-Tag (Zero Gap) */}
              <div className="relative -mt-3 flex flex-col items-center">
                {/* Satin ribbon strip anchored behind the wax seal at top:-6px, stretching 1:1 with pullY */}
                <motion.div
                  style={{ height: ribbonTailHeight }}
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 left-1/2 z-10 w-5 -translate-x-1/2 border-x border-amber-300/45 bg-[linear-gradient(90deg,#641020_0%,#a71e37_45%,#b92641_55%,#641020_100%)] shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                />

                {/* Draggable Parchment Pull-Tag physically clamped onto the bottom of the crimson ribbon */}
                <motion.button
                  type="button"
                  style={{ y: pullY, marginTop: '34px' }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishIncompletePull}
                  onPointerCancel={finishIncompletePull}
                  onKeyDown={handleKeyDown}
                  aria-label={`${config.scrollTagPrompt}. Drag down firmly to unwrap the scroll.`}
                  className={`group relative z-20 flex touch-none select-none flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#090c18] ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  {/* Folded Brass Clasp clamping directly around the crimson satin ribbon */}
                  <div
                    aria-hidden="true"
                    className="relative z-10 flex h-3 w-7 items-center justify-center rounded-sm border border-amber-200/70 bg-gradient-to-b from-[#e8c26b] via-[#b4812b] to-[#6e4b12] shadow-md"
                  >
                    <span className="h-0.5 w-4 rounded-full bg-amber-100/60" />
                  </div>

                  {/* Brass Grommet Pin + Ivory Notched Parchment Tag */}
                  <div className="relative -mt-0.5 flex flex-col items-center overflow-hidden rounded-b-lg rounded-t-sm border border-[#a97e4f]/75 bg-[#fcf5e5] px-5 pt-2.5 pb-3 text-center shadow-[0_12px_26px_rgba(12,8,4,0.5)] transition-colors group-hover:bg-white">
                    <span
                      aria-hidden="true"
                      className="mb-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#b4833b] bg-[#751326]"
                    />
                    <span className="whitespace-nowrap font-sans text-xs font-medium tracking-[0.14em] uppercase text-[#4a2e1b]">
                      {tagLabel}
                    </span>

                    {/* Live tension bar filling as she tugs downward toward DELIBERATE_TUG_PX */}
                    <div
                      aria-hidden="true"
                      className="mt-2 h-1 w-full overflow-hidden rounded-full bg-amber-900/15"
                    >
                      <motion.div
                        style={{ scaleX: tugTensionProgress, transformOrigin: 'left center' }}
                        className="h-full w-full bg-gradient-to-r from-[#9f1d35] to-[#d97706]"
                      />
                    </div>
                  </div>
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
