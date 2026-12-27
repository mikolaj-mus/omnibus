import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { advance, createGame, freeValues, giveAnswer, placeBet, score, viewFor, type Game, type Question } from './engine';
import { pickQuestions } from './questions';
import { Room, HOST_ID, type Link } from '../net/room';
import { VERSION, cleanName, parseToHost, type ToGuest } from '../net/protocol';

const mk = (n: number, cat = 9): Question[] => Array.from({ length: n }, (_, i) => ({
  id: `${cat}-${i}`, cat, diff: 'easy', type: 'multiple', q: `Pytanie ${cat}-${i}`, ok: `TAK-${cat}-${i}`, bad: ['a', 'b', 'c'], why: 'SEKRET',
}));
const two = () => createGame(mk(10), [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]);
const right = (g: Game) => g.rounds[g.round].correct;
const wrong = (g: Game) => (right(g) + 1) % 4;

describe('zasady', () => {
  it('pozwala użyć każdej stawki tylko raz', () => {
    let g = placeBet(two(), 'a', 0, 7);
    expect(placeBet(g, 'a', 0, 8)).toBe(g);
    g = advance(advance(advance(g)));
    expect(g).toMatchObject({ round: 1, phase: 'bet' });
    expect(placeBet(g, 'a', 1, 7)).toBe(g);
    expect(freeValues(placeBet(g, 'a', 1, 3).players[0])).toEqual([1, 2, 4, 5, 6, 8, 9, 10]);
  });
  it('odrzuca ruchy spoza zakresu, fazy i rundy', () => {
    const g = two();
    for (const v of [0, 11, 1.5, NaN]) expect(placeBet(g, 'a', 0, v)).toBe(g);
    expect(placeBet(g, 'a', 1, 5)).toBe(g);
    expect(placeBet(g, 'x', 0, 5)).toBe(g);
    expect(giveAnswer(g, 'a', 0, 0)).toBe(g);
    const h = advance(g);
    expect(giveAnswer(h, 'a', 0, 4)).toBe(h);
    expect(placeBet(h, 'a', 0, 5)).toBe(h);
  });
  it('po czasie daje najniższą wolną stawkę i brak odpowiedzi', () => {
    let g = advance(placeBet(two(), 'a', 0, 1));
    expect(g.players.map((p) => p.bets[0])).toEqual([1, 1]);
    g = advance(advance(g));
    g = advance(g);
    expect(g.players[0].bets[1]).toBe(2);
    expect(g.players[0].answers[0]).toBeNull();
  });
  it('komplet dobrych odpowiedzi to 55 punktów, a remis dzieli miejsce', () => {
    let g = createGame(mk(10), ['a', 'b', 'c'].map((id) => ({ id, name: id })));
    for (let i = 0; i < 10; i++) {
      for (const id of ['a', 'b', 'c']) g = placeBet(g, id, i, i + 1);
      g = advance(g);
      g = giveAnswer(g, 'a', i, right(g)); g = giveAnswer(g, 'b', i, right(g)); g = giveAnswer(g, 'c', i, wrong(g));
      g = advance(advance(g));
    }
    expect(g.phase).toBe('end');
    expect(g.players.map((p) => score(g, p))).toEqual([55, 55, 0]);
    expect(viewFor(g, 'c').players.map((p) => p.place)).toEqual([1, 1, 3]);
  });
  it('nie ujawnia pytania w fazie stawek ani odpowiedzi przed końcem rundy', () => {
    let g = placeBet(two(), 'b', 0, 9);
    expect(viewFor(g, 'a').question).toBeUndefined();
    expect(JSON.stringify(viewFor(g, 'a'))).not.toContain('Pytanie');
    g = giveAnswer(advance(g), 'b', 0, 2);
    const v = viewFor(g, 'a');
    expect(v.correct).toBeUndefined();
    expect(JSON.stringify(v)).not.toContain('SEKRET');
    expect(viewFor(advance(g), 'a').why).toBe('SEKRET');
    expect(v.players.every((p) => !('bet' in p) && !('answer' in p))).toBe(true);
    expect(viewFor(advance(g), 'a').correct).toBe(right(g));
  });
});

it('pomija pola ruchów, których jeszcze nie było', () => {
  const g = two();
  expect(Object.keys(viewFor(g, 'a').me)).toEqual(['id', 'free']);
  expect(Object.keys(viewFor(advance(g), 'a').me)).toEqual(['id', 'free', 'bet']);
});

describe('losowanie pytań', () => {
  const pool = [...mk(30, 9), ...mk(30, 22), ...mk(30, 23)];
  it('bez powtórek i tylko z wybranych kategorii', () => {
    const p = pickQuestions(pool, [9, 22]);
    expect(new Set(p.map((q) => q.id)).size).toBe(10);
    expect(p.filter((q) => q.cat === 9)).toHaveLength(5);
    expect(p.some((q) => q.cat === 23)).toBe(false);
  });
  it('grupa światów fantasy nie wypiera zwykłej wiedzy', () => {
    const worlds = [33, 34, 36, 37, 40, 49, 50, 51, 52];
    const main = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
    const big = [...worlds, ...main].flatMap((c) => mk(12, c));
    const p = pickQuestions(big, [...worlds, ...main]);
    expect(p.filter((q) => worlds.includes(q.cat)).length).toBeLessThanOrEqual(1);
    const only = pickQuestions(big, [36, 37]);
    expect(only).toHaveLength(10);
    expect(only.filter((q) => q.cat === 36)).toHaveLength(5);
  });
  it('unika pytań widzianych niedawno', () => {
    const seen = mk(20, 9).map((q) => q.id);
    expect(pickQuestions(pool, [9], seen).some((q) => seen.includes(q.id))).toBe(false);
    const all = mk(30, 9).map((q) => q.id);
    expect(pickQuestions(pool, [9], all).map((q) => q.id).sort()).toEqual(all.slice(0, 10).sort());
  });
});

describe('protokół', () => {
  it('odrzuca śmieci', () => {
    for (const x of [null, 1, 'x', [], {}, { t: 'bet', round: '0', value: 1 }, { t: 'answer', round: 0 },
      { t: 'hello', v: 1, name: '  ', token: 'a'.repeat(32) }, { t: 'hello', v: 1, name: 'A', token: 'x' }]) expect(parseToHost(x)).toBeNull();
    expect(cleanName('  Ala\n\u0000 ma  ' + 'x'.repeat(40))).toHaveLength(20);
  });
});

describe('pokój', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const tok = (n: number) => n.toString(16).padStart(32, '0');
  const guest = () => {
    const got: ToGuest[] = [];
    const link: Link & { got: ToGuest[]; closed: boolean } = { got, closed: false, send: (m) => { got.push(m); }, close() { this.closed = true; } };
    return link;
  };
  const last = (l: { got: ToGuest[] }) => l.got.at(-1);
  const room = () => new Room('Host', [], () => mk(10), () => {});
  const hello = (r: Room, l: Link, n: number, name = 'Ala') => r.receive(l, { t: 'hello', v: VERSION, name, token: tok(n) });
  const phase = (r: Room) => { const s = r.stateFor(HOST_ID); return s.kind === 'game' ? `${s.view.round}:${s.view.phase}` : 'lobby'; };

  it('rozróżnia te same nicki, pilnuje limitu i wersji', () => {
    const r = room(); const links = Array.from({ length: 8 }, guest);
    links.forEach((l, i) => hello(r, l, i + 1));
    expect(last(links[7])).toEqual({ t: 'error', code: 'full' });
    const s = r.stateFor(HOST_ID);
    expect(s.kind === 'lobby' && s.players.slice(0, 3).map((p) => p.name)).toEqual(['Host', 'Ala', 'Ala (2)']);
    const old = guest(); r.receive(old, { t: 'hello', v: 99, name: 'X', token: tok(50) });
    expect(last(old)).toEqual({ t: 'error', code: 'version' });
  });
  it('przechodzi dalej po ruchach wszystkich albo po czasie', () => {
    const r = room(); const l = guest(); hello(r, l, 1); r.start();
    r.bet(5); expect(phase(r)).toBe('0:bet');
    r.receive(l, { t: 'bet', round: 0, value: 5 }); expect(phase(r)).toBe('0:answer');
    expect(JSON.stringify(last(l))).not.toContain('"correct"');
    vi.advanceTimersByTime(20_000); expect(phase(r)).toBe('0:reveal');
    vi.advanceTimersByTime(25_000); expect(phase(r)).toBe('1:bet');
  });
  it('nie czeka na rozłączonych i pozwala wrócić na swoje miejsce', () => {
    const r = room(); const l = guest(); hello(r, l, 1); r.start();
    r.bet(5); r.drop(l); expect(phase(r)).toBe('0:answer');
    const stranger = guest(); hello(r, stranger, 2, 'Obcy');
    expect(last(stranger)).toEqual({ t: 'error', code: 'started' });
    const back = guest(); hello(r, back, 1);
    const m = last(back);
    expect(m?.t === 'state' && m.state.kind === 'game' && m.state.view.me.id).toBe('p1');
  });
  it('po odświeżeniu stare połączenie nie wyrzuca gracza', () => {
    const r = room(); const l = guest(); hello(r, l, 1); r.start();
    const back = guest(); hello(r, back, 1); r.drop(l);
    const s = r.stateFor(HOST_ID);
    expect(s.kind === 'game' && s.view.players.every((p) => p.connected)).toBe(true);
  });
  it('ignoruje ruchy przed dołączeniem', () => {
    const r = room(); const l = guest(); hello(r, guest(), 1); r.start();
    r.receive(l, { t: 'bet', round: 0, value: 3 });
    expect(l.got).toEqual([]);
  });
});
