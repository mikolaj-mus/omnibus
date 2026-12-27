import data from '../data/questions.pl.json';
import { CATEGORIES, groupOf } from './categories';
import { ROUNDS, shuffle, type Question } from './engine';

export const QUESTIONS = data as Question[];
const KEY = 'omnibus.widziane';

/**
 * Losuje pytania tak, by kategorie się nie powtarzały, dopóki są inne do wyboru,
 * a wiele światów fantasy nie wyparło zwykłej wiedzy (każda grupa światów liczy się
 * w losowaniu jak jedna kategoria), a pytania widziane niedawno trafiały do gry na końcu (najstarsze najpierw).
 */
export function pickQuestions(
  pool: Question[], cats: number[], seen: string[] = [], count = ROUNDS, rnd: () => number = Math.random,
): Question[] {
  const age = new Map(seen.map((id, i) => [id, i + 1]));
  const byCat = new Map<number, Question[]>();
  for (const q of shuffle(pool, rnd)) if (cats.includes(q.cat)) byCat.set(q.cat, [...(byCat.get(q.cat) ?? []), q]);
  for (const list of byCat.values()) list.sort((a, b) => (age.get(a.id) ?? 0) - (age.get(b.id) ?? 0));
  const slots = new Map<string, number[]>();
  for (const c of shuffle([...byCat.keys()], rnd)) {
    const g = groupOf(c);
    const key = g === 'main' ? String(c) : g;
    slots.set(key, [...(slots.get(key) ?? []), c]);
  }
  const out: Question[] = [];
  while (out.length < count) {
    const open = shuffle([...slots.keys()], rnd).filter((s) => slots.get(s)!.length > 0);
    if (open.length === 0) break;
    for (const s of open) {
      if (out.length >= count) break;
      const cats = slots.get(s)!;
      const c = cats.shift()!;
      out.push(byCat.get(c)!.shift()!);
      if (byCat.get(c)!.length > 0) cats.push(c);
    }
  }
  return out;
}

export function loadSeen(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function drawForGame(cats: number[]): Question[] {
  const seen = loadSeen();
  const picked = pickQuestions(QUESTIONS, cats.length ? cats : CATEGORIES.map((c) => c.id), seen);
  const ids = new Set(picked.map((q) => q.id));
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen.filter((id) => !ids.has(id)), ...ids].slice(-800)));
  } catch { /* tryb prywatny */ }
  return picked;
}
