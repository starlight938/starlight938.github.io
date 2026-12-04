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
      aria-label="Elapsed time"
      className="relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-10 pb-4 text-center sm:pt-14 sm:pb-6"
    >
      {/* Main romantic headline */}
      <h1
        id="timer-headline"
        style={{ textWrap: 'balance' }}
        className="max-w-3xl font-serif text-3xl font-medium tracking-tight text-[#faf3e6] sm:text-5xl md:text-6xl"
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
        className="mt-5 grid w-full max-w-3xl grid-cols-2 divide-y divide-amber-200/10 rounded-2xl border backdrop-blur-md sm:mt-8 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center justify-center px-3 py-3.5 sm:px-4 sm:py-6">
            <span className="font-mono text-3xl font-semibold tracking-tight text-amber-200 tabular-nums sm:text-5xl">
              {unit.value}
            </span>
            <span className="mt-1.5 font-sans text-[11px] tracking-[0.2em] uppercase text-stone-300/75 sm:mt-2 sm:text-xs">
              {unit.label}
            </span>
          </div>
        ))}
      </motion.div>

      {/* Flowing continuation directly beneath the live timer */}
      <div
        style={{ textWrap: 'balance' }}
        className="mt-5 max-w-2xl space-y-1.5 font-serif text-lg leading-relaxed text-[#efe6d5]/90 sm:mt-6 sm:space-y-2 sm:text-2xl"
      >
        <p>to say this to you.</p>
        <p className="text-base text-[#efe6d5]/80 sm:text-xl">
          If I sent this to you now, it means I finally gathered the courage to confess everything.
        </p>
      </div>
    </section>
  );
}
