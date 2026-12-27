import { getBest } from '../prefs';
import { Logo } from '../ui';
import { CategoryPicker } from './Setup';

export function Home({ cats, onCats, go }: {
  cats: number[]; onCats: (v: number[]) => void; go: (at: 'solo' | 'host' | 'join') => void;
}) {
  const best = getBest();
  return (
    <main className="page">
      <Logo />
      <h1>Omnibus</h1>
      <p className="tagline">Od stolic świata po gwiazdy kina. Sprawdź, ile naprawdę wiesz i ile odważysz się postawić.</p>
      <div className="actions">
        <button className="primary" onClick={() => go('solo')}>Graj solo →</button>
        <button className="accent" onClick={() => go('host')}>Zagraj ze znajomymi</button>
        <button className="ghost" onClick={() => go('join')}>Mam kod pokoju</button>
      </div>
      {best > 0 && <p className="muted">Twój rekord solo: <strong>{best}</strong> / 55 pkt</p>}

      <h2>Wybierz kategorie</h2>
      <CategoryPicker value={cats} onChange={onCats} />

      <h2>Jak grać</h2>
      <ol className="rules">
        <li><strong>Zobacz kategorię.</strong> Pytanie jest jeszcze ukryte.</li>
        <li><strong>Wyceń je od 1 do 10.</strong> Każdej wartości użyjesz tylko raz w grze.</li>
        <li><strong>Odpowiedz.</strong> Dobra odpowiedź daje postawione punkty, zła daje zero.</li>
      </ol>

      <footer>
        Pytania: <a href="https://opentdb.com" target="_blank" rel="noreferrer">Open Trivia Database</a>, wybrane, częściowo zmienione i
        przetłumaczone na polski, licencja{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pl" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
        Wiele pytań o Harrym Potterze i światach fantasy powstało na potrzeby tej gry. To nieoficjalny quiz fanowski.
      </footer>
    </main>
  );
}
