export interface ProposalConfig {
  recipientName: string;
  senderName: string;
  startDateIso: string;
  darknessWhisper: string;
  timerLeadIn: string;
  timerSubcaption: string;
  ropePrompt: string;
  ropeActivatedLabel: string;
  scrollTagPrompt: string;
  scrollTitle: string;
  letterBody: string;
  finaleQuote: string;
  actionButtonLabel: string;
  celebrationTitle: string;
  celebrationMessage: string;
}

export interface ElapsedTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isFuture: boolean;
}
