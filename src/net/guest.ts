import { Peer, type DataConnection } from 'peerjs';
import { LOST_MS, PING_MS, VERSION, newToken, parseToGuest, peerId, type ErrorCode, type ToHost } from './protocol';
import { Base, type Session } from './session';

const CONNECT_MS = 15_000;
const RETRIES = 4;
const key = (code: string) => `omnibus.pokoj.${code}`;

export function savedSeat(code: string): { name: string; token: string } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(key(code)) ?? 'null');
    return typeof v?.name === 'string' && typeof v?.token === 'string' ? v : null;
  } catch { return null; }
}

export class GuestSession extends Base implements Session {
  readonly role = 'guest';
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private token: string;
  private tries = 0;
  private seen = Date.now();
  private timeout: ReturnType<typeof setTimeout> | undefined;
  private beat: ReturnType<typeof setInterval>;
  private done = false;

  constructor(readonly code: string, private name: string) {
    super();
    const seat = savedSeat(code);
    this.token = seat?.token ?? newToken();
    try { sessionStorage.setItem(key(code), JSON.stringify({ name, token: this.token })); } catch { /* tryb prywatny */ }
    this.beat = setInterval(() => {
      if (!this.conn?.open) return;
      if (Date.now() - this.seen > LOST_MS) this.lost('closed');
      else this.send({ t: 'ping' });
    }, PING_MS);
    this.connect();
  }

  private connect() {
    this.peer?.destroy();
    const peer = (this.peer = new Peer());
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => { if (this.peer === peer) this.lost('blocked'); }, CONNECT_MS);
    peer.on('error', (e) => {
      if (this.peer !== peer || this.conn?.open) return;
      if (e.type === 'browser-incompatible') this.fail('browser');
      else this.lost(e.type === 'peer-unavailable' ? 'missing' : e.type === 'webrtc' ? 'blocked' : 'server');
    });
    peer.on('open', () => {
      const conn = (this.conn = peer.connect(peerId(this.code), { reliable: true, serialization: 'json' }));
      conn.on('open', () => { this.seen = Date.now(); this.send({ t: 'hello', v: VERSION, name: this.name, token: this.token }); });
      conn.on('close', () => { if (this.conn === conn) this.lost('closed'); });
      conn.on('data', (raw) => {
        if (this.conn !== conn || this.done) return;
        this.seen = Date.now();
        const m = parseToGuest(raw);
        if (m?.t === 'error') this.fail(m.code);
        if (m?.t === 'state') {
          clearTimeout(this.timeout);
          this.tries = 0;
          this.reconnecting = false;
          this.state = m.state;
          this.emit();
        }
      });
    });
  }

  /** Po wejściu do pokoju próbujemy wrócić kilka razy; przy pierwszym łączeniu od razu pokazujemy błąd. */
  private lost(code: ErrorCode) {
    if (this.done) return;
    clearTimeout(this.timeout);
    this.conn = null;
    if (!this.state || this.tries >= RETRIES) return this.fail(this.state ? 'closed' : code);
    this.tries++;
    this.reconnecting = true;
    this.emit();
    this.timeout = setTimeout(() => this.connect(), 1500);
  }

  private fail(code: ErrorCode) { if (this.done) return; this.error = code; this.shutdown(); this.emit(); }
  private send(m: ToHost) { if (this.conn?.open) void this.conn.send(m); }
  private shutdown() {
    this.done = true;
    clearTimeout(this.timeout);
    clearInterval(this.beat);
    const { peer } = this;
    setTimeout(() => peer?.destroy(), 300);
  }

  bet(value: number) { if (this.state?.kind === 'game') this.send({ t: 'bet', round: this.state.view.round, value }); }
  answer(index: number) { if (this.state?.kind === 'game') this.send({ t: 'answer', round: this.state.view.round, index }); }
  leave() {
    if (!this.done) { this.send({ t: 'leave' }); this.shutdown(); }
    try { sessionStorage.removeItem(key(this.code)); } catch { /* nic */ }
  }
}
