import type { GameView } from '../game/engine';

export const VERSION = 2;
export const NAME_MAX = 20;
export const PING_MS = 3_000;
export const LOST_MS = 15_000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez mylących I, O, 0, 1
export const CODE_LEN = 6;

export type ErrorCode = 'version' | 'full' | 'started' | 'missing' | 'blocked' | 'server' | 'closed' | 'browser';

export type ToHost =
  | { t: 'hello'; v: number; name: string; token: string }
  | { t: 'bet'; round: number; value: number }
  | { t: 'answer'; round: number; index: number }
  | { t: 'leave' }
  | { t: 'ping' };

export interface Clock { left: number; limit: number }
export interface LobbyPlayer { id: string; name: string; connected: boolean; host: boolean }
export type RoomState =
  | { kind: 'lobby'; me: string; players: LobbyPlayer[]; cats: number[] }
  | { kind: 'game'; view: GameView; clock: Clock | null };
export type ToGuest =
  | { t: 'state'; state: RoomState }
  | { t: 'error'; code: ErrorCode }
  | { t: 'ping' };

export const cleanName = (s: string): string =>
  s.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, NAME_MAX).trim();

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LEN));
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}
export const newToken = (): string =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

export const cleanCode = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
export const peerId = (code: string): string => `omnibus-pl-${code}`;

/** Sprawdza wiadomość z sieci. Wszystko, co nie pasuje do protokołu, daje null. */
export function parseToHost(raw: unknown): ToHost | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as Record<string, unknown>;
  const int = (x: unknown): x is number => Number.isInteger(x);
  switch (m.t) {
    case 'hello': {
      if (!int(m.v) || typeof m.name !== 'string' || typeof m.token !== 'string') return null;
      const name = cleanName(m.name.slice(0, 200));
      return name && /^[0-9a-f]{32}$/.test(m.token) ? { t: 'hello', v: m.v, name, token: m.token } : null;
    }
    case 'bet': return int(m.round) && int(m.value) ? { t: 'bet', round: m.round, value: m.value } : null;
    case 'answer': return int(m.round) && int(m.index) ? { t: 'answer', round: m.round, index: m.index } : null;
    case 'leave': return { t: 'leave' };
    case 'ping': return { t: 'ping' };
    default: return null;
  }
}

export function parseToGuest(raw: unknown): ToGuest | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as { t?: unknown; state?: { kind?: unknown } | null };
  if (m.t === 'ping' || m.t === 'error') return raw as ToGuest;
  if (m.t === 'state' && (m.state?.kind === 'lobby' || m.state?.kind === 'game')) return raw as ToGuest;
  return null;
}
