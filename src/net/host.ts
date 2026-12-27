import { Peer, type DataConnection } from 'peerjs';
import { drawForGame } from '../game/questions';
import { LOST_MS, PING_MS, newCode, peerId } from './protocol';
import { HOST_ID, Room, type Link } from './room';
import { Base, type Session } from './session';

export class HostSession extends Base implements Session {
  readonly role = 'host';
  code: string | null = null;
  private peer: Peer | null = null;
  private room: Room;
  private links = new Map<Link, { conn: DataConnection; seen: number }>();
  private beat: ReturnType<typeof setInterval>;
  private done = false;

  constructor(name: string, cats: number[]) {
    super();
    this.room = new Room(name, cats, drawForGame, () => this.sync());
    this.open(3);
    this.beat = setInterval(() => this.heartbeat(), PING_MS);
    window.addEventListener('pagehide', this.bye);
  }

  private open(tries: number) {
    const code = newCode();
    const peer = (this.peer = new Peer(peerId(code)));
    peer.on('open', () => { this.code = code; this.sync(); });
    peer.on('connection', (conn) => this.accept(conn));
    // Utrata serwera pośredniczącego nie zrywa trwających połączeń, ale blokuje nowe.
    peer.on('disconnected', () => { if (!this.done && !peer.destroyed) setTimeout(() => { if (!this.done && !peer.destroyed) peer.reconnect(); }, 2000); });
    peer.on('error', (e) => {
      if (this.done) return;
      if (e.type === 'unavailable-id' && !this.code && tries > 0) { peer.destroy(); this.open(tries - 1); return; }
      if (this.code) return; // pokój już działa
      this.error = e.type === 'browser-incompatible' ? 'browser' : 'server';
      this.emit();
    });
  }

  private accept(conn: DataConnection) {
    const link: Link = {
      send: (m) => { if (conn.open) void conn.send(m); },
      close: () => { setTimeout(() => conn.close(), 300); },
    };
    this.links.set(link, { conn, seen: Date.now() });
    conn.on('data', (raw) => {
      const l = this.links.get(link);
      if (l) l.seen = Date.now();
      this.room.receive(link, raw);
    });
    const gone = () => { this.links.delete(link); this.room.drop(link); };
    conn.on('close', gone);
    conn.on('error', gone);
  }

  private heartbeat() {
    for (const [link, l] of this.links) {
      if (Date.now() - l.seen > LOST_MS) { this.links.delete(link); this.room.drop(link); l.conn.close(); }
      else link.send({ t: 'ping' });
    }
  }

  private sync() { if (this.code) { this.state = this.room.stateFor(HOST_ID); this.emit(); } }
  private bye = () => { for (const link of this.links.keys()) link.send({ t: 'error', code: 'closed' }); };

  bet(v: number) { this.room.bet(v); }
  answer(i: number) { this.room.answer(i); }
  next() { this.room.next(); }
  start() { this.room.start(); }
  setCats(c: number[]) { this.room.setCats(c); }
  kick(id: string) { this.room.kick(id); }
  leave() {
    if (this.done) return;
    this.done = true;
    this.bye();
    this.room.stop();
    clearInterval(this.beat);
    window.removeEventListener('pagehide', this.bye);
    setTimeout(() => this.peer?.destroy(), 500);
  }
}
