import { GAME_ID, SAVE_SCHEMA_VERSION } from './saveManager';
import { normalizeLanguage } from './i18n';
import type { GameLanguage } from './types';

export const PLAYGAMEFREE_ORIGIN = 'https://playgamefree.app';

export const ALLOWED_PORTAL_COMMANDS = new Set([
  'PLAYGAMEFREE_CHECK_SAVE',
  'PLAYGAMEFREE_CONTINUE',
  'PLAYGAMEFREE_NEW_GAME',
  'PLAYGAMEFREE_SAVE',
  'PLAYGAMEFREE_PAUSE',
  'PLAYGAMEFREE_SET_LANGUAGE',
  'PLAYGAMEFREE_AD_REWARD',
  'PLAYGAMEFREE_PURCHASE_COMPLETE'
] as const);

export type PortalIncomingCommand =
  | 'PLAYGAMEFREE_CHECK_SAVE'
  | 'PLAYGAMEFREE_CONTINUE'
  | 'PLAYGAMEFREE_NEW_GAME'
  | 'PLAYGAMEFREE_SAVE'
  | 'PLAYGAMEFREE_PAUSE'
  | 'PLAYGAMEFREE_SET_LANGUAGE'
  | 'PLAYGAMEFREE_AD_REWARD'
  | 'PLAYGAMEFREE_PURCHASE_COMPLETE';

export type PortalOutgoingEvent =
  | 'GAME_LOADING'
  | 'GAME_READY'
  | 'GAME_STARTED'
  | 'SAVE_STATUS'
  | 'SAVE_COMPLETED'
  | 'GAME_COMPLETED'
  | 'GAME_LANGUAGE_CHANGED'
  | 'AD_REQUEST'
  | 'PURCHASE_REQUEST';

export interface PortalCommandHandlers {
  onCheckSave: () => void;
  onContinue: () => void;
  onNewGame: () => void;
  onSave: () => void;
  onPause: () => void;
  onSetLanguage?: (lang: GameLanguage) => void;
  onAdReward?: (context?: string, granted?: boolean) => void;
  onPurchaseComplete?: (packId: string) => void;
}

export interface ParsedPortalMessage {
  type: PortalIncomingCommand;
  lang?: GameLanguage;
  adContext?: string;
  adGranted?: boolean;
  packId?: string;
}

export function isEmbeddedInPortalParent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.parent && window.parent !== window);
  } catch {
    return false;
  }
}

export function postPortalMessage(
  type: PortalOutgoingEvent,
  payload: Record<string, unknown> = {}
): boolean {
  if (!isEmbeddedInPortalParent()) return false;
  try {
    window.parent.postMessage(
      {
        type,
        gameId: GAME_ID,
        schemaVersion: SAVE_SCHEMA_VERSION,
        timestamp: Date.now(),
        ...payload
      },
      PLAYGAMEFREE_ORIGIN
    );
    return true;
  } catch {
    // Safe no-op when opened directly or hosted under a different preview parent
    return false;
  }
}

export function emitGameLoading(progress: number, stage?: string): boolean {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  return postPortalMessage('GAME_LOADING', {
    progress: clamped,
    ...(stage ? { stage } : {})
  });
}

export function emitGameReady(extra: Record<string, unknown> = {}): boolean {
  return postPortalMessage('GAME_READY', extra);
}

export function emitGameStarted(mode: 'continue' | 'new_game' | 'play', extra: Record<string, unknown> = {}): boolean {
  return postPortalMessage('GAME_STARTED', { mode, ...extra });
}

export function emitSaveStatus(
  status: 'available' | 'empty' | 'saving' | 'saved' | 'error',
  extra: Record<string, unknown> = {}
): boolean {
  return postPortalMessage('SAVE_STATUS', { status, ...extra });
}

export function emitSaveCompleted(reason: string, updatedAt?: string): boolean {
  return postPortalMessage('SAVE_COMPLETED', {
    reason,
    ...(updatedAt ? { updatedAt } : {})
  });
}

export function emitGameCompleted(
  outcome: 'player' | 'ai' | 'draw',
  extra: Record<string, unknown> = {}
): boolean {
  return postPortalMessage('GAME_COMPLETED', { outcome, ...extra });
}

export function emitGameLanguageChanged(
  lang: GameLanguage,
  extra: Record<string, unknown> = {}
): boolean {
  return postPortalMessage('GAME_LANGUAGE_CHANGED', { lang, ...extra });
}

export function emitAdRequest(context: 'battle' | 'daily' | 'menu', extra: Record<string, unknown> = {}): boolean {
  return postPortalMessage('AD_REQUEST', { context, ...extra });
}

export function emitPurchaseRequest(packId: string, coins: number, oneTime = false): boolean {
  return postPortalMessage('PURCHASE_REQUEST', { packId, coins, oneTime });
}

export function parseIncomingPortalMessage(event: MessageEvent): ParsedPortalMessage | null {
  if (typeof window === 'undefined') return null;
  if (event.origin !== PLAYGAMEFREE_ORIGIN) return null;
  if (!window.parent || window.parent === window || event.source !== window.parent) return null;
  const data = event.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (data.gameId !== GAME_ID) return null;
  if (typeof data.type !== 'string' || !ALLOWED_PORTAL_COMMANDS.has(data.type as PortalIncomingCommand)) {
    return null;
  }
  const type = data.type as PortalIncomingCommand;
  const record = data as Record<string, unknown>;
  const nested =
    record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
      ? (record.payload as Record<string, unknown>)
      : null;
  const lang =
    normalizeLanguage(record.lang ?? record.language ?? nested?.lang ?? nested?.language) || undefined;
  if (type === 'PLAYGAMEFREE_SET_LANGUAGE' && !lang) {
    return null;
  }
  const adContext = typeof (record.context ?? nested?.context) === 'string'
    ? String(record.context ?? nested?.context).slice(0, 32)
    : undefined;
  const adGranted = typeof (record.granted ?? nested?.granted) === 'boolean'
    ? Boolean(record.granted ?? nested?.granted)
    : undefined;
  const packId = typeof (record.packId ?? nested?.packId) === 'string'
    ? String(record.packId ?? nested?.packId).slice(0, 48)
    : undefined;
  if (type === 'PLAYGAMEFREE_PURCHASE_COMPLETE' && !packId) {
    return null;
  }
  return {
    type,
    ...(lang ? { lang } : {}),
    ...(adContext ? { adContext } : {}),
    ...(adGranted !== undefined ? { adGranted } : {}),
    ...(packId ? { packId } : {})
  };
}

export function validateIncomingPortalMessage(event: MessageEvent): PortalIncomingCommand | null {
  return parseIncomingPortalMessage(event)?.type ?? null;
}

export function attachPlayGameFreeBridge(handlers: PortalCommandHandlers): () => void {
  if (typeof window === 'undefined') return () => {};

  const onMessage = (event: MessageEvent) => {
    const parsed = parseIncomingPortalMessage(event);
    if (!parsed) return;

    if (parsed.lang && parsed.type !== 'PLAYGAMEFREE_SET_LANGUAGE') {
      handlers.onSetLanguage?.(parsed.lang);
    }

    switch (parsed.type) {
      case 'PLAYGAMEFREE_CHECK_SAVE':
        handlers.onCheckSave();
        break;
      case 'PLAYGAMEFREE_CONTINUE':
        handlers.onContinue();
        break;
      case 'PLAYGAMEFREE_NEW_GAME':
        handlers.onNewGame();
        break;
      case 'PLAYGAMEFREE_SAVE':
        handlers.onSave();
        break;
      case 'PLAYGAMEFREE_PAUSE':
        handlers.onPause();
        break;
      case 'PLAYGAMEFREE_SET_LANGUAGE':
        if (parsed.lang) {
          handlers.onSetLanguage?.(parsed.lang);
        }
        break;
      case 'PLAYGAMEFREE_AD_REWARD':
        handlers.onAdReward?.(parsed.adContext, parsed.adGranted !== false);
        break;
      case 'PLAYGAMEFREE_PURCHASE_COMPLETE':
        if (parsed.packId) {
          handlers.onPurchaseComplete?.(parsed.packId);
        }
        break;
    }
  };

  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}
