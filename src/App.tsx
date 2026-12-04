/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  DEFAULT_PROPOSAL_CONFIG,
  STORAGE_KEY,
  calculateElapsedTime,
  loadInitialConfig,
} from './data/defaultProposal';
import {
  deleteProposalById,
  fetchPublishedProposalById,
  recordLanternClick,
  saveProposalToFirestore,
  subscribeLanternClicks,
  subscribeUserProposals,
  upsertUserProfile,
  type LanternClickRecord,
  type SavedProposalRecord,
} from './services/proposalService';
import { ProposalConfig } from './types/proposal';
import { StarlightCanvas } from './components/StarlightCanvas';
import { SkyLanternsLayer } from './components/SkyLanternsLayer';
import { FlashlightOverlay } from './components/FlashlightOverlay';
import { LiveLoveTimer } from './components/LiveLoveTimer';
import { LightPullRope } from './components/LightPullRope';
import { AncientScroll } from './components/AncientScroll';
import { RomanticFinale } from './components/RomanticFinale';
import { CreatorStudioDrawer } from './components/CreatorStudioDrawer';
import { MobileTorchScrollControls } from './components/MobileTorchScrollControls';
import twilightBackdropUrl from './assets/images/twilight_sky_backdrop_1796297701785.jpg';

const TWILIGHT_BACKDROP_PATH = twilightBackdropUrl;

export default function App() {
  const [config, setConfig] = useState<ProposalConfig>(() => loadInitialConfig());
  const [elapsed, setElapsed] = useState(() => calculateElapsedTime(config.startDateIso));
  const [lightsOn, setLightsOn] = useState(false);
  const [revealOrigin, setRevealOrigin] = useState<{ x: number; y: number } | null>(null);
  const [scrollOpened, setScrollOpened] = useState(false);
  const [celebrationTrigger, setCelebrationTrigger] = useState(0);
  const [studioOpen, setStudioOpen] = useState(false);

  // Firebase Auth & Firestore state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedProposals, setSavedProposals] = useState<SavedProposalRecord[]>([]);
  const [lanternClicks, setLanternClicks] = useState<LanternClickRecord[]>([]);
  const [activeProposalId, setActiveProposalId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('p');
  });
  const [activeProposalOwnerId, setActiveProposalOwnerId] = useState<string | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<string | null>(null);

  const secretTapCountRef = useRef(0);
  const secretTapTimerRef = useRef<number | null>(null);

  // Load shared published proposal from Firestore if ?p=<proposalId> is in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const proposalId = params.get('p');
    if (!proposalId) return;

    let cancelled = false;
    void fetchPublishedProposalById(proposalId)
      .then((loaded) => {
        if (!cancelled && loaded) {
          setConfig(loaded.config);
          setActiveProposalId(proposalId);
          setActiveProposalOwnerId(loaded.ownerId);
        }
      })
      .catch(() => {
        // Keep local/default fallback if unavailable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Track Firebase Auth readiness & sync creator profile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && currentUser.emailVerified) {
        void upsertUserProfile(currentUser).catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to creator's saved Firestore proposals & lantern click events when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setSavedProposals([]);
      setLanternClicks([]);
      return;
    }

    const unsubProposals = subscribeUserProposals(
      user.uid,
      (items) => setSavedProposals(items),
      () => {}
    );
    const unsubClicks = subscribeLanternClicks(
      user,
      (clicks) => setLanternClicks(clicks),
      () => {}
    );

    return () => {
      unsubProposals();
      unsubClicks();
    };
  }, [authReady, user]);

  // Live 1-second timer tick
  useEffect(() => {
    setElapsed(calculateElapsedTime(config.startDateIso));
    const intervalId = window.setInterval(() => {
      setElapsed(calculateElapsedTime(config.startDateIso));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [config.startDateIso]);

  // Persist local edits to localStorage
  const handleUpdateConfig = useCallback((next: ProposalConfig) => {
    setConfig(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleResetDefaults = useCallback(() => {
    setConfig(DEFAULT_PROPOSAL_CONFIG);
    setActiveProposalId(null);
    setActiveProposalOwnerId(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      const url = new URL(window.location.href);
      url.hash = '';
      url.searchParams.delete('p');
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch {
      // Ignore errors
    }
  }, []);

  const handleSignIn = async () => {
    try {
      setCloudFeedback(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setCloudFeedback(err instanceof Error ? err.message : 'Sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCloudFeedback(null);
  };

  const handleSaveToCloud = async (
    status: 'draft' | 'published'
  ): Promise<string | null> => {
    if (!user) return null;
    setCloudSaving(true);
    setCloudFeedback(null);
    try {
      const savedId = await saveProposalToFirestore(
        user.uid,
        config,
        activeProposalId,
        status
      );
      setActiveProposalId(savedId);
      setActiveProposalOwnerId(user.uid);
      setCloudFeedback('Saved to Cloud Firestore.');
      return savedId;
    } catch (err) {
      setCloudFeedback(err instanceof Error ? err.message : 'Failed to save to Firestore.');
      return null;
    } finally {
      setCloudSaving(false);
    }
  };

  const handleLoadCloudProposal = (record: SavedProposalRecord) => {
    setActiveProposalId(record.id);
    setActiveProposalOwnerId(record.ownerId);
    handleUpdateConfig(record.config);
    setCloudFeedback(`Loaded "${record.config.scrollTitle}".`);
  };

  const handleDeleteCloudProposal = async (id: string) => {
    try {
      await deleteProposalById(id);
      if (activeProposalId === id) {
        setActiveProposalId(null);
        setActiveProposalOwnerId(null);
      }
      setCloudFeedback('Deleted saved proposal.');
    } catch (err) {
      setCloudFeedback(err instanceof Error ? err.message : 'Failed to delete proposal.');
    }
  };

  const handleNewProposal = () => {
    setActiveProposalId(null);
    setActiveProposalOwnerId(null);
    setConfig(DEFAULT_PROPOSAL_CONFIG);
    setCloudFeedback('Started a new draft.');
  };

  // Secret keyboard shortcut (Shift + E) to open Creator Studio
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'e') {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (!isTyping) {
          e.preventDefault();
          setStudioOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSecretFooterTap = () => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) {
      window.clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 3) {
      secretTapCountRef.current = 0;
      setStudioOpen(true);
      return;
    }
    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 800);
  };

  const handlePullLightsOn = (origin: { x: number; y: number }) => {
    setRevealOrigin(origin);
    setLightsOn(true);
  };

  const handleUnsealScroll = () => {
    setScrollOpened(true);
  };

  const handleCelebrate = useCallback(() => {
    setCelebrationTrigger((c) => c + 1);
    void recordLanternClick(activeProposalId, activeProposalOwnerId).catch(() => {
      // Keep lantern celebration flowing seamlessly even if offline
    });
  }, [activeProposalId, activeProposalOwnerId]);

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-[2600ms] ${
        lightsOn ? 'bg-[#090c18]' : 'bg-[#04050a]'
      }`}
    >
      {/* Illuminated Starlit Twilight Sky Backdrop */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-[2800ms] ${
          lightsOn ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={TWILIGHT_BACKDROP_PATH}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(245,158,11,0.16),transparent_62%),linear-gradient(180deg,rgba(8,11,22,0.58)_0%,rgba(9,12,24,0.88)_55%,rgba(7,9,18,0.96)_100%)]" />
      </div>

      {/* Background Twinkling Stars (behind content) */}
      <StarlightCanvas lightsOn={lightsOn} />

      {/* Flashlight Darkness Layer & Slow Cinematic Reveal */}
      <FlashlightOverlay lightsOn={lightsOn} revealOrigin={revealOrigin} />

      {/* Main Story Experience */}
      <main className="relative z-20 flex flex-col items-center">
        {/* Act I: Live Relationship Timer discovered via flashlight */}
        <LiveLoveTimer elapsed={elapsed} config={config} lightsOn={lightsOn} />

        {/* Act II: Vintage Lamp & Pull Chain */}
        <LightPullRope
          lightsOn={lightsOn}
          prompt={config.ropePrompt}
          activatedLabel={config.ropeActivatedLabel}
          onPullComplete={handlePullLightsOn}
        />

        {/* Act III: Folded Ancient Scroll with Attached Ribbon Tag & Physical Unroll */}
        <AncientScroll
          config={config}
          elapsed={elapsed}
          lightsOn={lightsOn}
          isOpened={scrollOpened}
          onUnseal={handleUnsealScroll}
          onRefold={() => setScrollOpened(false)}
        />

        {/* Act IV: Closing Note & Glowing Sky Lanterns Release */}
        <RomanticFinale
          config={config}
          lightsOn={lightsOn}
          onCelebrate={handleCelebrate}
        />
      </main>

      {/* Foreground Sky Lanterns & Fireflies (rendered IN FRONT of text frame boxes) */}
      <SkyLanternsLayer lightsOn={lightsOn} celebrationTrigger={celebrationTrigger} />

      {/* Mobile-only Scroll Up/Down Arrows in Darkness Mode (removed once lights are turned on) */}
      <MobileTorchScrollControls lightsOn={lightsOn} studioOpen={studioOpen} />

      {/* Quiet Footer with Discreet Triple-Tap Creator Trigger */}
      <footer className="relative z-20 border-t border-amber-200/10 bg-[#070a14] py-8 text-center">
        <div className="mx-auto flex max-w-2xl items-center justify-center gap-3 px-6 font-sans text-xs text-stone-400/75">
          <span>Written for {config.recipientName}</span>
          <button
            type="button"
            onClick={handleSecretFooterTap}
            title="Triple-click or press Shift+E to edit"
            aria-label="Star emblem"
            className="cursor-default px-1 py-1 text-amber-300/60 transition-colors hover:text-amber-200 focus:outline-none"
          >
            ✦
          </button>
          <span>{config.senderName}</span>
        </div>
      </footer>

      {/* Hidden Creator Studio Drawer */}
      <CreatorStudioDrawer
        isOpen={studioOpen}
        config={config}
        lightsOn={lightsOn}
        scrollOpened={scrollOpened}
        user={user}
        authReady={authReady}
        savedProposals={savedProposals}
        lanternClicks={lanternClicks}
        activeProposalId={activeProposalId}
        cloudSaving={cloudSaving}
        cloudFeedback={cloudFeedback}
        onClose={() => setStudioOpen(false)}
        onUpdateConfig={handleUpdateConfig}
        onResetDefaults={handleResetDefaults}
        onToggleLights={() => {
          setRevealOrigin({ x: window.innerWidth / 2, y: window.innerHeight * 0.45 });
          setLightsOn((prev) => !prev);
        }}
        onToggleScroll={() => setScrollOpened((prev) => !prev)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onSaveToCloud={handleSaveToCloud}
        onLoadCloudProposal={handleLoadCloudProposal}
        onDeleteCloudProposal={(id) => void handleDeleteCloudProposal(id)}
        onNewProposal={handleNewProposal}
      />
    </div>
  );
}
