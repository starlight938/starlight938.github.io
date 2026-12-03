import { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Moon } from 'lucide-react';
import { ProposalConfig } from '../types/proposal';

interface RomanticFinaleProps {
  config: ProposalConfig;
  lightsOn: boolean;
  onCelebrate: () => void;
}

export function RomanticFinale({
  config,
  lightsOn: _lightsOn,
  onCelebrate,
}: RomanticFinaleProps) {
  const [pulseCount, setPulseCount] = useState(0);

  const handleReleaseLanterns = () => {
    setPulseCount((c) => c + 1);
    onCelebrate();
  };

  return (
    <section
      aria-label="Closing note and sky lanterns"
      className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-10 pb-28 text-center sm:pt-16 sm:pb-36"
    >
      {/* Delicate starlight divider */}
      <div className="mb-10 flex w-full max-w-sm items-center gap-4" aria-hidden="true">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-300/30 to-transparent" />
        <span className="font-serif text-sm text-amber-200/70">✦</span>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-300/30 to-transparent" />
      </div>

      {/* Main Closing Note Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full rounded-2xl border px-8 py-10 transition-all duration-700 sm:px-12 sm:py-14 ${
          pulseCount > 0
            ? 'border-amber-300/40 bg-[#0e1324]/85 shadow-[0_20px_60px_rgba(245,158,11,0.22)]'
            : 'border-amber-200/15 bg-[#0a0e1c]/65 shadow-[0_16px_50px_rgba(4,6,15,0.7)]'
        } backdrop-blur-md`}
      >
        {/* Soft ambient candlelight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-[radial-gradient(circle_at_50%_40%,rgba(251,191,36,0.1),transparent_70%)]"
        />

        <div className="mx-auto mb-6 flex h-10 w-10 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/10 text-amber-200">
          <Moon className="h-4 w-4" />
        </div>

        <p
          style={{ textWrap: 'balance' }}
          className="mx-auto max-w-2xl font-serif text-xl leading-relaxed text-[#fcf6eb] sm:text-2xl md:text-[1.7rem]"
        >
          {config.finaleQuote}
        </p>

        {/* Intentional 2-3 line breathing space before the sky lantern prompt */}
        <p className="mt-12 font-serif text-lg italic text-amber-100/85 sm:mt-14 sm:text-xl">
          If this made you happy...
        </p>

        {/* Glowing Release Sky Lanterns Button */}
        <div className="mt-6 flex flex-col items-center">
          <div className="relative inline-flex items-center justify-center">
            {/* Soft breathing lantern glow aura behind the button */}
            <span
              aria-hidden="true"
              className="animate-lantern-glow pointer-events-none absolute -inset-3 rounded-2xl bg-[radial-gradient(circle,rgba(251,191,36,0.52)_0%,rgba(245,158,11,0.2)_52%,transparent_76%)] blur-md"
            />

            <motion.button
              type="button"
              onClick={handleReleaseLanterns}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="group relative inline-flex items-center gap-3 rounded-xl border border-amber-100/80 bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 px-8 py-3.5 font-sans text-sm font-semibold tracking-wide text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.6),0_10px_32px_rgba(245,158,11,0.4)] transition-shadow hover:shadow-[0_0_42px_rgba(253,224,138,0.85),0_14px_40px_rgba(251,191,36,0.6)] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-100"
            >
              <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
              <span className="whitespace-nowrap">{config.actionButtonLabel}</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
