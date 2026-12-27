// Czyste zasady gry – bez Reacta, sieci i zegarów.
export const ROUNDS = 10;
export const MAX_PLAYERS = 8;
export const BET_MS = 20_000;
export const ANSWER_MS = 20_000;
export const REVEAL_MS = 25_000;

export interface Question {
  id: string;
  cat: number;
  diff: 'easy' | 'medium' | 'hard';
  type: 'multiple' | 'boolean';
  q: string;
  ok: string;
  bad: string[];
  /** Wyjaśnienie albo historia, pokazywane po odpowiedzi. */
  why: string;
}

export type Phase = 'bet' | 'answer' | 'reveal' | 'end';

export interface Round { cat: number; q: string; options: string[]; correct: number; why: string }

export interface Player {
  id: string;
  name: string;
  connected: boolean;
  /** Indeks = numer rundy; undefined = jeszcze nie wybrano. */
  bets: (number | undefined)[];
  /** null = brak odpowiedzi w czasie. */
  answers: (number | null | undefined)[];
}

export interface Game { phase: Phase; round: number; rounds: Round[]; players: Player[] }

export function shuffle<T>(items: readonly T[], rnd: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function toRound(q: Question, rnd: () => number = Math.random): Round {
  const options = q.type === 'boolean' ? ['Prawda', 'Fałsz'] : shuffle([q.ok, ...q.bad], rnd);
  return { cat: q.cat, q: q.q, options, correct: options.indexOf(q.ok), why: q.why };
}

export function createGame(questions: Question[], players: { id: string; name: string; connected?: boolean }[]): Game {
  if (questions.length === 0 || questions.length > ROUNDS) throw new Error('Nieprawidłowa liczba pytań');
  return {
    phase: 'bet',
    round: 0,
    rounds: questions.map((q) => toRound(q)),
    players: players.map((p) => ({ id: p.id, name: p.name, connected: p.connected ?? true, bets: [], answers: [] })),
  };
}

export const freeValues = (p: Player): number[] =>
  Array.from({ length: ROUNDS }, (_, i) => i + 1).filter((v) => !p.bets.includes(v));

const editPlayer = (g: Game, id: string, fn: (p: Player) => Player): Game => ({
  ...g,
  players: g.players.map((p) => (p.id === id ? fn(p) : p)),
});

const setAt = <T,>(arr: T[], i: number, v: T): T[] => {
  const copy = [...arr];
  copy[i] = v;
  return copy;
};

/** Nieprawidłowe ruchy zwracają niezmieniony stan. */
export function placeBet(g: Game, id: string, round: number, value: number): Game {
  const p = g.players.find((x) => x.id === id);
  if (!p || g.phase !== 'bet' || round !== g.round || p.bets[round] !== undefined) return g;
  if (!freeValues(p).includes(value)) return g;
  return editPlayer(g, id, (x) => ({ ...x, bets: setAt(x.bets, round, value) }));
}

export function giveAnswer(g: Game, id: string, round: number, index: number): Game {
  const p = g.players.find((x) => x.id === id);
  if (!p || g.phase !== 'answer' || round !== g.round || p.answers[round] !== undefined) return g;
  if (!Number.isInteger(index) || index < 0 || index >= g.rounds[round].options.length) return g;
  return editPlayer(g, id, (x) => ({ ...x, answers: setAt(x.answers, round, index) }));
}

export const setConnected = (g: Game, id: string, connected: boolean): Game =>
  editPlayer(g, id, (p) => ({ ...p, connected }));

const isReady = (g: Game, p: Player): boolean =>
  g.phase === 'bet' ? p.bets[g.round] !== undefined : g.phase === 'answer' ? p.answers[g.round] !== undefined : false;

/** Czy wszyscy obecni gracze wykonali już ruch? */
export function everyoneReady(g: Game): boolean {
  const present = g.players.filter((p) => p.connected);
  return present.length > 0 && present.every((p) => isReady(g, p));
}

/** Przechodzi do następnej fazy, uzupełniając brakujące ruchy. */
export function advance(g: Game): Game {
  switch (g.phase) {
    case 'bet':
      return {
        ...g,
        phase: 'answer',
        players: g.players.map((p) =>
          p.bets[g.round] === undefined ? { ...p, bets: setAt(p.bets, g.round, freeValues(p)[0]) } : p),
      };
    case 'answer':
      return {
        ...g,
        phase: 'reveal',
        players: g.players.map((p) =>
          p.answers[g.round] === undefined ? { ...p, answers: setAt(p.answers, g.round, null) } : p),
      };
    case 'reveal':
      return g.round + 1 >= g.rounds.length ? { ...g, phase: 'end' } : { ...g, phase: 'bet', round: g.round + 1 };
    case 'end':
      return g;
  }
}

export function score(g: Game, p: Player): number {
  const done = g.phase === 'reveal' || g.phase === 'end' ? g.round + 1 : g.round;
  let sum = 0;
  for (let i = 0; i < done; i++) if (p.answers[i] === g.rounds[i].correct) sum += p.bets[i] ?? 0;
  return sum;
}

export interface PlayerView {
  id: string;
  name: string;
  connected: boolean;
  score: number;
  place: number;
  ready: boolean;
  bet?: number;
  answer?: number | null;
}
export interface HistoryItem { cat: number; q: string; correct: string; mine: string | null; bet: number; good: boolean; why: string }
export interface GameView {
  phase: Phase;
  round: number;
  total: number;
  cat: number;
  question?: { q: string; options: string[] };
  correct?: number;
  why?: string;
  me: { id: string; free: number[]; bet?: number; answer?: number | null };
  players: PlayerView[];
  history?: HistoryItem[];
}

/** To, co wolno zobaczyć danemu graczowi. Poprawna odpowiedź pojawia się dopiero w fazie „reveal”. */
export function viewFor(g: Game, id: string): GameView {
  const me = g.players.find((p) => p.id === id);
  if (!me) throw new Error('Nieznany gracz');
  const r = g.rounds[g.round];
  const shown = g.phase === 'reveal' || g.phase === 'end';
  const scores = g.players.map((p) => score(g, p));
  return {
    phase: g.phase,
    round: g.round,
    total: g.rounds.length,
    cat: r.cat,
    ...(g.phase !== 'bet' && { question: { q: r.q, options: r.options } }),
    ...(shown && { correct: r.correct, why: r.why }),
    me: {
      id,
      free: freeValues(me),
      // Brak ruchu = brak pola. Sieć mogłaby zamienić undefined na null, a null znaczy „czas minął”.
      ...(me.bets[g.round] !== undefined && { bet: me.bets[g.round] }),
      ...(me.answers[g.round] !== undefined && { answer: me.answers[g.round] }),
    },
    players: g.players
      .map((p, i) => ({
        id: p.id,
        name: p.name,
        connected: p.connected,
        score: scores[i],
        place: 1 + scores.filter((s) => s > scores[i]).length,
        ready: isReady(g, p),
        ...(shown && { bet: p.bets[g.round], answer: p.answers[g.round] }),
      }))
      .sort((a, b) => a.place - b.place),
    ...(g.phase === 'end' && {
      history: g.rounds.map((x, i) => {
        const a = me.answers[i];
        return {
          cat: x.cat, q: x.q, correct: x.options[x.correct],
          mine: a === null || a === undefined ? null : x.options[a],
          bet: me.bets[i] ?? 0, good: a === x.correct, why: x.why,
        };
      }),
    }),
  };
}
