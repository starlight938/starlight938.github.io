import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ProposalConfig } from '../types/proposal';

export type ProposalStatus = 'draft' | 'published' | 'archived';

export interface SavedProposalRecord {
  id: string;
  ownerId: string;
  status: ProposalStatus;
  config: ProposalConfig;
  updatedAtMs: number;
}

export interface PublishedProposalResult {
  config: ProposalConfig;
  ownerId: string;
}

export interface LanternClickRecord {
  id: string;
  proposalId: string;
  proposalOwnerId: string;
  message: string;
  clickedAtLocal: string;
  clickedAtIso: string;
  createdAtMs: number;
}

const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function clampString(value: string, fallback: string, maxLength: number): string {
  const trimmed = value.trim();
  const safe = trimmed.length > 0 ? trimmed : fallback;
  return safe.slice(0, maxLength);
}

function generateValidId(prefix: string): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  const randomBytes = new Uint8Array(14);
  window.crypto.getRandomValues(randomBytes);
  randomBytes.forEach((b) => {
    suffix += chars[b % chars.length];
  });
  return `${prefix}_${suffix}`;
}

export function generateValidProposalId(): string {
  return generateValidId('prop');
}

export function sanitizeProposalPayload(config: ProposalConfig): ProposalConfig {
  return {
    recipientName: clampString(config.recipientName, 'You', 80),
    senderName: clampString(config.senderName, 'Always Yours', 80),
    startDateIso: clampString(config.startDateIso, '2026-10-06T00:00', 40),
    darknessWhisper: clampString(config.darknessWhisper, '-', 240),
    timerLeadIn: clampString(config.timerLeadIn, 'I have been waiting for', 200),
    timerSubcaption: clampString(config.timerSubcaption, '-', 280),
    ropePrompt: clampString(config.ropePrompt, 'Pull the rope to turn the lights on', 160),
    ropeActivatedLabel: clampString(config.ropeActivatedLabel, 'Lamp lit', 160),
    scrollTagPrompt: clampString(config.scrollTagPrompt, 'Pull down to untie', 120),
    scrollTitle: clampString(
      config.scrollTitle,
      "I feel it's the right time to explain everything...",
      160
    ),
    letterBody: clampString(config.letterBody, 'You mean everything to me.', 8000),
    finaleQuote: clampString(
      config.finaleQuote,
      "I'm assuming you already knew about this from the very beginning. I'm not expecting you to say anything immediately—take all the time you need. Whatever your answer is, I will truly accept it.",
      500
    ),
    actionButtonLabel: clampString(config.actionButtonLabel, 'Release Sky Lanterns', 80),
    celebrationTitle: clampString(config.celebrationTitle, '-', 160),
    celebrationMessage: clampString(config.celebrationMessage, '-', 500),
  };
}

export async function upsertUserProfile(user: User): Promise<void> {
  if (!VALID_ID_PATTERN.test(user.uid)) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  const displayName = clampString(user.displayName || 'Creator', 'Creator', 100);
  const email = clampString(user.email || 'user@example.com', 'user@example.com', 200);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProposals(
  uid: string,
  onData: (items: SavedProposalRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'proposals';
  const q = query(collection(db, path), where('ownerId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedProposalRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0;
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          status: (data.status as ProposalStatus) || 'draft',
          updatedAtMs: updatedTs,
          config: {
            recipientName: String(data.recipientName || ''),
            senderName: String(data.senderName || ''),
            startDateIso: String(data.startDateIso || '2026-10-06T00:00'),
            darknessWhisper: String(data.darknessWhisper || '-'),
            timerLeadIn: String(data.timerLeadIn || ''),
            timerSubcaption: String(data.timerSubcaption || '-'),
            ropePrompt: String(data.ropePrompt || ''),
            ropeActivatedLabel: String(data.ropeActivatedLabel || '-'),
            scrollTagPrompt: String(data.scrollTagPrompt || ''),
            scrollTitle: String(data.scrollTitle || ''),
            letterBody: String(data.letterBody || ''),
            finaleQuote: String(data.finaleQuote || ''),
            actionButtonLabel: String(data.actionButtonLabel || ''),
            celebrationTitle: String(data.celebrationTitle || '-'),
            celebrationMessage: String(data.celebrationMessage || '-'),
          },
        };
      });

      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveProposalToFirestore(
  uid: string,
  rawConfig: ProposalConfig,
  existingId?: string | null,
  status: 'draft' | 'published' = 'published'
): Promise<string> {
  const proposalId =
    existingId && VALID_ID_PATTERN.test(existingId) ? existingId : generateValidProposalId();
  const path = `proposals/${proposalId}`;
  const ref = doc(db, 'proposals', proposalId);
  const sanitized = sanitizeProposalPayload(rawConfig);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        status,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        status,
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    }
    return proposalId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublishedProposalById(
  proposalId: string
): Promise<PublishedProposalResult | null> {
  if (!VALID_ID_PATTERN.test(proposalId)) return null;
  const path = `proposals/${proposalId}`;
  try {
    const snap = await getDoc(doc(db, 'proposals', proposalId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownerId: String(data.ownerId || ''),
      config: {
        recipientName: String(data.recipientName || 'You'),
        senderName: String(data.senderName || 'Always Yours'),
        startDateIso: String(data.startDateIso || '2026-10-06T00:00'),
        darknessWhisper: String(data.darknessWhisper || '-'),
        timerLeadIn: String(data.timerLeadIn || ''),
        timerSubcaption: String(data.timerSubcaption || '-'),
        ropePrompt: String(data.ropePrompt || ''),
        ropeActivatedLabel: String(data.ropeActivatedLabel || '-'),
        scrollTagPrompt: String(data.scrollTagPrompt || ''),
        scrollTitle: String(data.scrollTitle || ''),
        letterBody: String(data.letterBody || ''),
        finaleQuote: String(data.finaleQuote || ''),
        actionButtonLabel: String(data.actionButtonLabel || ''),
        celebrationTitle: String(data.celebrationTitle || '-'),
        celebrationMessage: String(data.celebrationMessage || '-'),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteProposalById(proposalId: string): Promise<void> {
  if (!VALID_ID_PATTERN.test(proposalId)) return;
  const path = `proposals/${proposalId}`;
  try {
    await deleteDoc(doc(db, 'proposals', proposalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordLanternClick(
  proposalId: string | null,
  proposalOwnerId: string | null
): Promise<void> {
  const safeProposalId =
    proposalId && VALID_ID_PATTERN.test(proposalId) && proposalOwnerId && VALID_ID_PATTERN.test(proposalOwnerId)
      ? proposalId
      : 'default';
  const safeOwnerId =
    safeProposalId === 'default' ? 'public_default' : (proposalOwnerId as string);

  const clickId = generateValidId('clk');
  const path = `lanternClicks/${clickId}`;
  const now = new Date();
  const clickedAtLocal = clampString(
    now.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }),
    now.toISOString(),
    80
  );
  const clickedAtIso = now.toISOString().slice(0, 40);

  try {
    await setDoc(doc(db, 'lanternClicks', clickId), {
      proposalId: safeProposalId,
      proposalOwnerId: safeOwnerId,
      message: 'clicked!',
      clickedAtLocal,
      clickedAtIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeLanternClicks(
  user: User,
  onData: (items: LanternClickRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'lanternClicks';
  const isDefaultOwner = user.email === 'rubhanalt@gmail.com' && user.emailVerified;

  let ownerItems: LanternClickRecord[] = [];
  let defaultItems: LanternClickRecord[] = [];

  const emitMerged = () => {
    const map = new Map<string, LanternClickRecord>();
    for (const item of [...ownerItems, ...defaultItems]) {
      map.set(item.id, item);
    }
    const merged = Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
    onData(merged);
  };

  const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): LanternClickRecord => {
    const data = d.data();
    const createdAtTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0;
    return {
      id: d.id,
      proposalId: String(data.proposalId || 'default'),
      proposalOwnerId: String(data.proposalOwnerId || 'public_default'),
      message: String(data.message || 'clicked!'),
      clickedAtLocal: String(data.clickedAtLocal || ''),
      clickedAtIso: String(data.clickedAtIso || ''),
      createdAtMs: createdAtTs,
    };
  };

  const ownerQuery = query(collection(db, path), where('proposalOwnerId', '==', user.uid));
  const unsubOwner = onSnapshot(
    ownerQuery,
    (snapshot) => {
      ownerItems = snapshot.docs.map((d) => mapDoc({ id: d.id, data: () => d.data() }));
      emitMerged();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  let unsubDefault: Unsubscribe | null = null;
  if (isDefaultOwner) {
    const defaultQuery = query(collection(db, path), where('proposalId', '==', 'default'));
    unsubDefault = onSnapshot(
      defaultQuery,
      (snapshot) => {
        defaultItems = snapshot.docs.map((d) => mapDoc({ id: d.id, data: () => d.data() }));
        emitMerged();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  }

  return () => {
    unsubOwner();
    if (unsubDefault) unsubDefault();
  };
}

export function buildFirestoreShareUrl(proposalId: string): string {
  const url = new URL(window.location.href);
  url.hash = '';
  url.searchParams.set('p', proposalId);
  return url.toString();
}
