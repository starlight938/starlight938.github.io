import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  X,
  Copy,
  Check,
  RotateCcw,
  Eye,
  EyeOff,
  ScrollText,
  Cloud,
  LogIn,
  LogOut,
  Trash2,
  Plus,
} from 'lucide-react';
import { ProposalConfig } from '../types/proposal';
import { encodeConfigToShareUrl } from '../data/defaultProposal';
import {
  buildFirestoreShareUrl,
  type LanternClickRecord,
  SavedProposalRecord,
} from '../services/proposalService';

interface CreatorStudioDrawerProps {
  isOpen: boolean;
  config: ProposalConfig;
  lightsOn: boolean;
  scrollOpened: boolean;
  user: User | null;
  authReady: boolean;
  savedProposals: SavedProposalRecord[];
  lanternClicks: LanternClickRecord[];
  activeProposalId: string | null;
  cloudSaving: boolean;
  cloudFeedback: string | null;
  onClose: () => void;
  onUpdateConfig: (next: ProposalConfig) => void;
  onResetDefaults: () => void;
  onToggleLights: () => void;
  onToggleScroll: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveToCloud: (status: 'draft' | 'published') => Promise<string | null>;
  onLoadCloudProposal: (record: SavedProposalRecord) => void;
  onDeleteCloudProposal: (id: string) => void;
  onNewProposal: () => void;
}

export function CreatorStudioDrawer({
  isOpen,
  config,
  lightsOn,
  scrollOpened,
  user,
  authReady,
  savedProposals,
  lanternClicks,
  activeProposalId,
  cloudSaving,
  cloudFeedback,
  onClose,
  onUpdateConfig,
  onResetDefaults,
  onToggleLights,
  onToggleScroll,
  onSignIn,
  onSignOut,
  onSaveToCloud,
  onLoadCloudProposal,
  onDeleteCloudProposal,
  onNewProposal,
}: CreatorStudioDrawerProps) {
  const [copied, setCopied] = useState(false);

  const handleFieldChange = <K extends keyof ProposalConfig>(field: K, value: ProposalConfig[K]) => {
    onUpdateConfig({ ...config, [field]: value });
  };

  const handleCopyShareLink = async () => {
    let shareUrl = encodeConfigToShareUrl(config);
    if (user) {
      const savedId = await onSaveToCloud('published');
      if (savedId) {
        shareUrl = buildFirestoreShareUrl(savedId);
      }
    } else if (activeProposalId) {
      shareUrl = buildFirestoreShareUrl(activeProposalId);
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      window.history.replaceState(null, '', shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Slide-over panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Creator Studio"
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-amber-200/15 bg-[#0d1120] text-[#f5efe6] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-amber-200/15 px-6 py-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-amber-100">
                  Creator Studio
                </h2>
                <p className="mt-0.5 font-sans text-xs text-stone-400">
                  Customize dates, names, and save your confession to Firestore.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Creator Studio"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-stone-300 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Stage Controls */}
            <div className="flex flex-wrap items-center gap-2 border-b border-amber-200/10 bg-[#0a0d19] px-6 py-3">
              <button
                type="button"
                onClick={onToggleLights}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300/25 bg-amber-400/10 px-3 py-1.5 font-sans text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                {lightsOn ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{lightsOn ? 'Replay Darkness' : 'Preview Lights On'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleScroll}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-sans text-xs font-medium text-stone-200 transition-colors hover:bg-white/10"
              >
                <ScrollText className="h-3.5 w-3.5" />
                <span>{scrollOpened ? 'Fold Scroll' : 'Preview Unsealed Scroll'}</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 font-sans text-sm">
              {/* Firebase Cloud Sync & Account Panel */}
              <div className="rounded-xl border border-amber-200/15 bg-[#12172b] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="h-4 w-4 text-amber-300" />
                    <div>
                      <p className="text-xs font-semibold text-amber-100">
                        Cloud Persistence
                      </p>
                      <p className="text-xs text-stone-400">
                        {!authReady
                          ? 'Checking account...'
                          : user
                            ? `Signed in as ${user.displayName || user.email}`
                            : 'Sign in with Google to save & view lantern clicks'}
                      </p>
                    </div>
                  </div>

                  {authReady && (
                    <div>
                      {!user ? (
                        <button
                          type="button"
                          onClick={onSignIn}
                          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          <span>Sign in with Google</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onSignOut}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign out</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {user && (
                  <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-stone-300">
                        Saved Proposals ({savedProposals.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onNewProposal}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-xs text-stone-200 transition-colors hover:bg-white/10"
                        >
                          <Plus className="h-3 w-3" />
                          <span>New</span>
                        </button>
                        <button
                          type="button"
                          disabled={cloudSaving}
                          onClick={() => void onSaveToCloud('published')}
                          className="inline-flex items-center gap-1.5 rounded-md border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 disabled:opacity-50"
                        >
                          <Cloud className="h-3 w-3" />
                          <span>{cloudSaving ? 'Saving...' : activeProposalId ? 'Update Cloud' : 'Save to Cloud'}</span>
                        </button>
                      </div>
                    </div>

                    {cloudFeedback && (
                      <p className="text-xs text-amber-200/90">{cloudFeedback}</p>
                    )}

                    {savedProposals.length > 0 && (
                      <ul className="space-y-1.5">
                        {savedProposals.map((item) => {
                          const isCurrent = item.id === activeProposalId;
                          return (
                            <li
                              key={item.id}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                isCurrent
                                  ? 'border-amber-300/45 bg-amber-400/10'
                                  : 'border-white/10 bg-[#0d1120]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onLoadCloudProposal(item)}
                                className="flex min-w-0 flex-1 flex-col text-left"
                              >
                                <span className="truncate font-medium text-white">
                                  For {item.config.recipientName} — {item.config.scrollTitle}
                                </span>
                                <span className="mt-0.5 text-[11px] text-stone-400">
                                  {item.status} · {item.config.startDateIso.slice(0, 10)}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onDeleteCloudProposal(item.id)}
                                aria-label="Delete saved proposal"
                                className="rounded p-1.5 text-stone-400 transition-colors hover:bg-white/10 hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {/* Recorded Sky Lantern Click Events */}
                    <div className="border-t border-white/10 pt-3">
                      <p className="text-xs font-medium text-stone-300">
                        Lantern Button Clicks ({lanternClicks.length})
                      </p>
                      {lanternClicks.length === 0 ? (
                        <p className="mt-1 text-xs text-stone-400">
                          No clicks recorded yet.
                        </p>
                      ) : (
                        <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                          {lanternClicks.map((click) => (
                            <li
                              key={click.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/20 bg-[#0d1120] px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-amber-200">{click.message}</span>
                              <span className="font-mono text-[11px] text-stone-300 tabular-nums">
                                {click.clickedAtLocal}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Editor Form Fields */}
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-stone-300">Her Name</span>
                    <input
                      type="text"
                      maxLength={80}
                      value={config.recipientName}
                      onChange={(e) => handleFieldChange('recipientName', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-stone-300">Your Name / Sign-off</span>
                    <input
                      type="text"
                      maxLength={80}
                      value={config.senderName}
                      onChange={(e) => handleFieldChange('senderName', e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-stone-300">
                    Start Date &amp; Time (When Feelings Began)
                  </span>
                  <input
                    type="datetime-local"
                    value={config.startDateIso.slice(0, 16)}
                    onChange={(e) => handleFieldChange('startDateIso', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 font-mono text-sm text-amber-100 focus:border-amber-300 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-stone-300">Timer Headline</span>
                  <input
                    type="text"
                    maxLength={200}
                    value={config.timerLeadIn}
                    onChange={(e) => handleFieldChange('timerLeadIn', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-stone-300">Scroll Title</span>
                  <input
                    type="text"
                    maxLength={160}
                    value={config.scrollTitle}
                    onChange={(e) => handleFieldChange('scrollTitle', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-stone-300">Confession Letter</span>
                    <span className="font-mono text-[11px] text-amber-300/80">
                      Tokens: {'{days}'} {'{hours}'} {'{minutes}'} {'{seconds}'}
                    </span>
                  </div>
                  <textarea
                    rows={10}
                    maxLength={8000}
                    value={config.letterBody}
                    onChange={(e) => handleFieldChange('letterBody', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2.5 text-sm leading-relaxed text-white focus:border-amber-300 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-stone-300">
                    Closing Note
                  </span>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={config.finaleQuote}
                    onChange={(e) => handleFieldChange('finaleQuote', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-stone-300">Button Label</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={config.actionButtonLabel}
                    onChange={(e) => handleFieldChange('actionButtonLabel', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#151a2e] px-3 py-2 text-sm text-white focus:border-amber-300 focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/15 bg-[#0a0d19] px-6 py-4">
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 font-sans text-xs font-medium text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Defaults</span>
              </button>

              <button
                type="button"
                disabled={cloudSaving}
                onClick={() => void handleCopyShareLink()}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2 font-sans text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copied
                    ? 'Shareable Link Copied!'
                    : user
                      ? 'Publish & Copy Cloud Link'
                      : 'Copy Shareable Proposal Link'}
                </span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
