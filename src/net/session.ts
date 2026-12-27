import type { ErrorCode, RoomState } from './protocol';

/** Wspólny interfejs gry solo, gospodarza i gościa – ekrany nie wiedzą, z czym rozmawiają. */
export interface Session {
  readonly role: 'solo' | 'host' | 'guest';
  readonly code: string | null;
  state: RoomState | null;
  error: ErrorCode | null;
  reconnecting: boolean;
  subscribe(fn: () => void): () => void;
  bet(value: number): void;
  answer(index: number): void;
  /** Tylko solo i gospodarz. */
  next?(): void;
  start?(): void;
  setCats?(cats: number[]): void;
  kick?(id: string): void;
  leave(): void;
}

export abstract class Base {
  state: RoomState | null = null;
  error: ErrorCode | null = null;
  reconnecting = false;
  private subs = new Set<() => void>();
  subscribe = (fn: () => void) => { this.subs.add(fn); return () => { this.subs.delete(fn); }; };
  protected emit() { this.subs.forEach((f) => f()); }
}
