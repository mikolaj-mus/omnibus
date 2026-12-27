import { useEffect, useState, type ReactNode } from 'react';
import { categoryById } from './game/categories';
import type { Clock, ErrorCode } from './net/protocol';

export const Logo = () => <div className="logo" aria-hidden="true">🧠</div>;

export const Card = ({ children, wide }: { children: ReactNode; wide?: boolean }) => (
  <main className={wide ? 'card wide' : 'card'}>{children}</main>
);

export const Back = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button className="back" onClick={onClick}>← {children}</button>
);

export function CategoryPill({ id }: { id: number }) {
  const c = categoryById(id);
  return <span className="pill"><span aria-hidden="true">{c.icon}</span> {c.name}</span>;
}

/** Pasek czasu liczony lokalnie od chwili otrzymania stanu. */
export function Timer({ clock }: { clock: Clock | null }) {
  const [left, setLeft] = useState(clock?.left ?? 0);
  useEffect(() => {
    if (!clock) return;
    const end = performance.now() + clock.left;
    const tick = () => setLeft(Math.max(0, end - performance.now()));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [clock]);
  if (!clock) return null;
  const s = Math.ceil(left / 1000);
  return (
    <div className={s <= 5 ? 'timer hurry' : 'timer'} role="timer" aria-label={`Pozostało sekund: ${s}`}>
      <div className="track"><div className="fill" style={{ width: `${(left / clock.limit) * 100}%` }} /></div>
      <span>{s} s</span>
    </div>
  );
}

export const ERRORS: Record<ErrorCode, string> = {
  missing: 'Nie ma takiego pokoju. Sprawdź kod albo poproś o nowy link.',
  full: 'Ten pokój jest już pełny (maksymalnie 8 graczy).',
  started: 'Gra w tym pokoju już trwa. Poczekaj na następną.',
  version: 'Masz inną wersję gry niż gospodarz. Odświeżcie stronę i spróbujcie ponownie.',
  blocked: 'Nie udało się połączyć z gospodarzem. Sieć (np. firmowa lub szkolna) może blokować połączenia. Spróbuj innej sieci.',
  server: 'Brak połączenia z serwerem pośredniczącym. Sprawdź internet i spróbuj ponownie.',
  closed: 'Połączenie z pokojem zostało zakończone. Gospodarz mógł wyjść z gry.',
  browser: 'Ta przeglądarka nie obsługuje gry wieloosobowej. Użyj aktualnej wersji Chrome, Firefoksa, Edge lub Safari.',
};
