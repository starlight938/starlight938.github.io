import { ElapsedTime, ProposalConfig } from '../types/proposal';

export const STORAGE_KEY = 'starlit_confession_config_v5';

export const DEFAULT_PROPOSAL_CONFIG: ProposalConfig = {
  recipientName: 'You',
  senderName: 'Always Yours',
  startDateIso: '2026-10-06T00:00',
  darknessWhisper: '-',
  timerLeadIn: 'I have been waiting for',
  timerSubcaption: '-',
  ropePrompt: 'Pull the rope to turn the lights on',
  ropeActivatedLabel: '-',
  scrollTagPrompt: 'Pull down to untie',
  scrollTitle: "I feel it's the right time to explain everything...",
  letterBody: `Before we started talking, days felt ordinary—almost monochrome, like walking through a room with all the curtains drawn.

Then you walked in. Even on the busiest days, a simple ten or fifteen minute conversation with you changed the entire color of my evening. You probably never realised how much lighter everything felt afterward, sometimes just because you smiled or asked how my day went. You made my days brighter—just like pulling that rope and turning the lights on.

I tried to understand how all of this happened. I've met plenty of people, and I've had plenty of good conversations. But somehow, with you, it always felt a little different. It is not just about you being kind or sweet—it is something else. I can't really explain it. To be honest, I tried to convince myself for a while that it was just my mind playing tricks on me, but everything simply developed on its own.

It took me {days} days—every single one of those {hours} hours and counting—to finally gather the courage to write this down. Back then, I kept silent because I thought maybe you did not feel the same way. What changed everything inside me might have just been another ordinary conversation to you. I was terrified that confessing would make things awkward between us, that you would pull away, and that I would lose even the moments we already shared. I was scared of losing the little moments we already shared. I didn't want something I felt to change the comfort of what we had.

Eventually, I realised that keeping this to myself wasn't making it any easier. I didn't write all this expecting anything from you. I just felt that you deserved to know what these little moments have meant to me, and I wanted to be honest about something I've kept to myself for a while. Whatever you feel about it, I hope we can still look back on those moments with the same warmth.

P.S. Even though I might have vibe-coded this whole website, every single feeling behind it is purely, genuinely mine.`,
  finaleQuote:
    "I'm assuming you already knew about this from the very beginning. I'm not expecting you to say anything immediately—take all the time you need. Whatever your answer is, I will truly accept it.",
  actionButtonLabel: 'Release Sky Lanterns',
  celebrationTitle: '-',
  celebrationMessage: '-',
};

export function calculateElapsedTime(startDateIso: string, now: number = Date.now()): ElapsedTime {
  const parsed = new Date(startDateIso).getTime();
  const target = Number.isNaN(parsed) ? new Date(DEFAULT_PROPOSAL_CONFIG.startDateIso).getTime() : parsed;
  const diffMs = now - target;
  const isFuture = diffMs < 0;
  const absSeconds = Math.floor(Math.abs(diffMs) / 1000);

  const days = Math.floor(absSeconds / 86400);
  const hours = Math.floor((absSeconds % 86400) / 3600);
  const minutes = Math.floor((absSeconds % 3600) / 60);
  const seconds = absSeconds % 60;

  return { days, hours, minutes, seconds, isFuture };
}

export function interpolateLetterTokens(
  text: string,
  elapsed: ElapsedTime,
  config: ProposalConfig
): string {
  return text
    .replace(/\{days\}/gi, String(elapsed.days))
    .replace(/\{hours\}/gi, String(elapsed.hours))
    .replace(/\{minutes\}/gi, String(elapsed.minutes))
    .replace(/\{seconds\}/gi, String(elapsed.seconds))
    .replace(/\{her\}/gi, config.recipientName)
    .replace(/\{me\}/gi, config.senderName);
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Utf8(base64Url: string): string {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64Url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeConfigToShareUrl(config: ProposalConfig): string {
  const encoded = toBase64Utf8(JSON.stringify(config));
  const url = new URL(window.location.href);
  url.hash = `c=${encoded}`;
  return url.toString();
}

export function loadInitialConfig(): ProposalConfig {
  try {
    const hash = window.location.hash;
    if (hash.startsWith('#c=')) {
      const jsonStr = fromBase64Utf8(hash.slice(3));
      const parsed = JSON.parse(jsonStr) as Partial<ProposalConfig>;
      return { ...DEFAULT_PROPOSAL_CONFIG, ...parsed };
    }
  } catch {
    // Fall back to localStorage or default if URL hash is malformed
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<ProposalConfig>;
      return { ...DEFAULT_PROPOSAL_CONFIG, ...parsed };
    }
  } catch {
    // Ignore storage errors
  }

  return DEFAULT_PROPOSAL_CONFIG;
}
