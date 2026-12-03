import { motion } from 'motion/react';
import { ElapsedTime, ProposalConfig } from '../types/proposal';

interface LiveLoveTimerProps {
  elapsed: ElapsedTime;
  config: ProposalConfig;
  lightsOn: boolean;
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function formatReadableStartDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'October 6, 2026';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function LiveLoveTimer({ elapsed, config, lightsOn }: LiveLoveTimerProps) {
  const formattedDate = formatReadableStartDate(config.startDateIso);

  const units = [
    { label: elapsed.days === 1 ? 'Day' : 'Days', value: String(elapsed.days) },
    { label: elapsed.hours === 1 ? 'Hour' : 'Hours', value: padTwo(elapsed.hours) },
    { label: elapsed.minutes === 1 ? 'Minute' : 'Minutes', value: padTwo(elapsed.minutes) },
    { label: elapsed.seconds === 1 ? 'Second' : 'Seconds', value: padTwo(elapsed.seconds) },
  ];

  return (
    <section
      aria-label="Live relationship clock"
      className="relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-20 pb-12 text-center sm:pt-28 sm:pb-16"
    >
      {/* Main romantic headline */}
      <h1
        style={{ textWrap: 'balance' }}
        className="max-w-3xl font-serif text-4xl font-medium tracking-tight text-[#faf3e6] sm:text-5xl md:text-6xl"
      >
        {config.timerLeadIn}
      </h1>

      {/* Live 4-unit tabular clock */}
      <motion.div
        initial={false}
        animate={{
          borderColor: lightsOn ? 'rgba(251, 191, 36, 0.28)' : 'rgba(251, 191, 36, 0.14)',
          backgroundColor: lightsOn ? 'rgba(18, 23, 42, 0.72)' : 'rgba(10, 12, 22, 0.55)',
        }}
        transition={{ duration: 0.9 }}
        className="mt-10 grid w-full max-w-3xl grid-cols-2 divide-y divide-amber-200/10 rounded-2xl border backdrop-blur-md sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center justify-center px-4 py-6 sm:py-8">
            <span className="font-mono text-4xl font-semibold tracking-tight text-amber-200 tabular-nums sm:text-5xl">
              {unit.value}
            </span>
            <span className="mt-2 font-sans text-xs tracking-[0.2em] uppercase text-stone-300/75">
              {unit.label}
            </span>
          </div>
        ))}
      </motion.div>

      {/* Flowing continuation directly beneath the live timer */}
      <div
        style={{ textWrap: 'balance' }}
        className="mt-8 max-w-2xl space-y-2 font-serif text-xl leading-relaxed text-[#efe6d5]/90 sm:text-2xl"
      >
        <p>to say this to you.</p>
        <p className="text-lg text-[#efe6d5]/80 sm:text-xl">
          If I sent this to you now, it means I finally gathered the courage to confess everything.
        </p>
      </div>
    </section>
  );
}
