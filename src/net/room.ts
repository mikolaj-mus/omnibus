// Logika pokoju po stronie gospodarza, niezależna od WebRTC (dzięki temu testowalna).
import { MAX_PLAYERS, createGame, giveAnswer, placeBet, setConnected, viewFor, type Question } from '../game/engine';
import { Runner } from '../game/runner';
import { VERSION, parseToHost, type RoomState, type ToGuest } from './protocol';

export interface Link { send(m: ToGuest): void; close(): void }
interface Member { id: string; name: string; token: string; link: Link | null }

export const HOST_ID = 'p0';

export class Room {
  private members: Member[];
  private runner: Runner | null = null;
  private counter = 0;
  cats: number[];

  constructor(hostName: string, cats: number[], private draw: (cats: number[]) => Question[], private onChange: () => void) {
    this.members = [{ id: HOST_ID, name: hostName, token: '', link: null }];
    this.cats = cats;
  }

  private online = (m: Member) => m.id === HOST_ID || m.link !== null;

  stateFor(id: string): RoomState {
    if (this.runner) return { kind: 'game', view: viewFor(this.runner.game, id), clock: this.runner.clock() };
    return {
      kind: 'lobby', me: id, cats: this.cats,
      players: this.members.map((m) => ({ id: m.id, name: m.name, connected: this.online(m), host: m.id === HOST_ID })),
    };
  }

  private broadcast = () => {
    const inGame = (id: string) => !this.runner || this.runner.game.players.some((p) => p.id === id);
    for (const m of this.members) if (m.link && inGame(m.id)) m.link.send({ t: 'state', state: this.stateFor(m.id) });
    this.onChange();
  };

  receive(link: Link, raw: unknown) {
    const msg = parseToHost(raw);
    if (!msg) return;
    if (msg.t === 'hello') return this.join(link, msg.v, msg.name, msg.token);
    const m = this.members.find((x) => x.link === link);
    if (!m) return;
    if (msg.t === 'bet') this.runner?.update((g) => placeBet(g, m.id, msg.round, msg.value));
    if (msg.t === 'answer') this.runner?.update((g) => giveAnswer(g, m.id, msg.round, msg.index));
    if (msg.t === 'leave') this.drop(link);
  }

  private join(link: Link, v: number, name: string, token: string) {
    const refuse = (code: 'version' | 'full' | 'started') => { link.send({ t: 'error', code }); link.close(); };
    if (v !== VERSION) return refuse('version');
    if (this.members.some((m) => m.link === link)) return;
    const known = this.members.find((m) => m.id !== HOST_ID && m.token === token);
    if (known) {
      const old = known.link;
      known.link = link;
      old?.close();
      if (this.runner) this.runner.game = setConnected(this.runner.game, known.id, true);
      return this.broadcast();
    }
    if (this.runner) return refuse('started');
    if (this.members.length >= MAX_PLAYERS) return refuse('full');
    let unique = name;
    for (let i = 2; this.members.some((m) => m.name.toLowerCase() === unique.toLowerCase()); i++) unique = `${name} (${i})`;
    this.members.push({ id: `p${++this.counter}`, name: unique, token, link });
    this.broadcast();
  }

  /** Zerwane połączenie. W poczekalni gracz znika, w grze jego miejsce czeka na powrót. */
  drop(link: Link) {
    const m = this.members.find((x) => x.link === link);
    if (!m) return;
    m.link = null;
    if (this.runner) this.runner.update((g) => setConnected(g, m.id, false));
    else { this.members = this.members.filter((x) => x !== m); this.broadcast(); }
  }

  kick(id: string) {
    const m = this.members.find((x) => x.id === id);
    if (!m?.link || this.runner) return;
    const { link } = m;
    link.send({ t: 'error', code: 'closed' });
    this.drop(link);
    link.close();
  }

  setCats(cats: number[]) { if (!this.runner) { this.cats = cats; this.broadcast(); } }

  start() {
    if (this.runner && this.runner.game.phase !== 'end') return;
    this.members = this.members.filter(this.online);
    if (this.members.length < 2) { this.runner = null; return this.broadcast(); }
    this.runner?.stop();
    this.runner = new Runner(createGame(this.draw(this.cats), this.members), true, this.broadcast);
    this.broadcast();
  }

  bet(v: number) { this.runner?.update((g) => placeBet(g, HOST_ID, g.round, v)); }
  answer(i: number) { this.runner?.update((g) => giveAnswer(g, HOST_ID, g.round, i)); }
  next() { if (this.runner?.game.phase === 'reveal') this.runner.next(); }
  stop() { this.runner?.stop(); }
}
