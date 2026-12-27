import { useState, type FormEvent } from 'react';
import { CATEGORIES, GROUPS, groupOf } from '../game/categories';
import { QUESTIONS } from '../game/questions';
import { CODE_LEN, NAME_MAX, cleanCode, cleanName } from '../net/protocol';
import { getName, setName } from '../prefs';
import { Back, Card, Logo } from '../ui';

export const ALL_CATS = CATEGORIES.map((c) => c.id);

/** Pusty wybór oznacza wszystkie kategorie. */
export function CategoryPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const n = value.length ? QUESTIONS.filter((q) => value.includes(q.cat)).length : QUESTIONS.length;
  return (
    <>
    <div className="cats" role="group" aria-label="Kategorie">
      <button className="pill" aria-pressed={value.length === 0} onClick={() => onChange([])}>Wszystkie</button>
    </div>
    {GROUPS.map((g) => {
      const list = CATEGORIES.filter((c) => groupOf(c.id) === g.id);
      const full = list.every((c) => value.includes(c.id));
      const others = value.filter((id) => groupOf(id) !== g.id);
      return (
        <section key={g.id} aria-label={g.name}>
          <div className="grouphead">
            <h3>{g.name}</h3>
            <button onClick={() => onChange(full ? others : [...others, ...list.map((c) => c.id)])}
              aria-label={`${full ? 'Odznacz' : 'Zaznacz'} całą grupę: ${g.name}`}>{full ? 'Odznacz' : 'Zaznacz całą grupę'}</button>
          </div>
          <div className="cats">
            {list.map((c) => (
              <button key={c.id} className="pill" aria-pressed={value.includes(c.id)}
                onClick={() => onChange(value.includes(c.id) ? value.filter((x) => x !== c.id) : [...value, c.id])}>
                <span aria-hidden="true">{c.icon}</span> {c.name}
              </button>
            ))}
          </div>
        </section>
      );
    })}
    <p className="muted catcount" role="status">{value.length ? 'Tylko wybrane kategorie' : 'Wszystkie kategorie'}. Liczba pytań: {n}.</p>
    </>
  );
}

export function SoloSetup({ cats, onCats, onBack, onStart }: {
  cats: number[]; onCats: (v: number[]) => void; onBack: () => void; onStart: (timed: boolean) => void;
}) {
  const [timed, setTimed] = useState(true);
  return (
    <Card wide>
      <Back onClick={onBack}>Wróć</Back>
      <h1 className="small">Gra solo</h1>
      <p className="muted">Wybierz jedną lub kilka kategorii albo zagraj ze wszystkich. 10 rund, maksymalnie 55 punktów.</p>
      <CategoryPicker value={cats} onChange={onCats} />
      <label className="check">
        <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Limit czasu: 20 sekund na ruch
      </label>
      <button className="primary full" onClick={() => onStart(timed)}>Zaczynamy →</button>
    </Card>
  );
}

export function HostSetup({ onBack, onStart }: { onBack: () => void; onStart: (name: string) => void }) {
  const [name, set] = useState(getName);
  const ok = cleanName(name);
  const submit = (e: FormEvent) => { e.preventDefault(); if (ok) { setName(ok); onStart(ok); } };
  return (
    <Card>
      <Back onClick={onBack}>Wróć</Back>
      <Logo />
      <p className="muted center">Utwórz pokój i zaproś do niego znajomych, maksymalnie 7 osób.</p>
      <form className="row" onSubmit={submit}>
        <input autoFocus value={name} maxLength={NAME_MAX} onChange={(e) => set(e.target.value)} placeholder="Twój nick…" aria-label="Twój nick" />
        <button className="primary square" disabled={!ok}>Utwórz</button>
      </form>
    </Card>
  );
}

export function Join({ code: given, onBack, onStart }: { code: string; onBack: () => void; onStart: (code: string, name: string) => void }) {
  const [code, setCode] = useState(given);
  const [name, set] = useState(getName);
  const ok = cleanName(name);
  const ready = ok && code.length === CODE_LEN;
  const submit = (e: FormEvent) => { e.preventDefault(); if (ready) { setName(ok); onStart(code, ok); } };
  return (
    <Card>
      <Back onClick={onBack}>Wróć</Back>
      <Logo />
      <p className="muted center">{given ? 'Masz zaproszenie do gry!' : 'Wpisz kod od gospodarza.'}</p>
      <form className="stack" onSubmit={submit}>
        <input className="code" autoFocus={!given} value={code} onChange={(e) => setCode(cleanCode(e.target.value))}
          placeholder="KOD" aria-label="Kod pokoju" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        <input autoFocus={!!given} value={name} maxLength={NAME_MAX} onChange={(e) => set(e.target.value)} placeholder="Twój nick…" aria-label="Twój nick" />
        <button className="primary full" disabled={!ready}>Dołącz</button>
      </form>
    </Card>
  );
}
