import { useEffect, useRef, useState } from 'react';
import type { GameView, PlayerView } from '../game/engine';
import type { Clock } from '../net/protocol';
import type { Session } from '../net/session';
import { getBest, saveBest } from '../prefs';
import { Back, Card, CategoryPill, Timer } from '../ui';

interface Props { session: Session; view: GameView; clock: Clock | null; onExit: () => void }
const VALUES = Array.from({ length: 10 }, (_, i) => i + 1);
const LETTERS = ['A', 'B', 'C', 'D'];

function useKeys(fn: (key: string) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) ref.current(e.key.toUpperCase()); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
}

export function GameScreen(props: Props) {
  const { view, clock, session, onExit } = props;
  if (view.phase === 'end') return <Results {...props} />;
  return (
    <Card wide>
      <div className="topbar">
        <Back onClick={onExit}>Zakończ</Back>
        <span className="muted">Runda {view.round + 1} z {view.total}</span>
      </div>
      <Timer clock={clock} />
      <div className="center"><CategoryPill id={view.cat} /></div>
      {view.phase === 'bet' ? <Bet key={view.round} {...props} /> : <Ask key={view.round} {...props} />}
      <Scoreboard view={view} solo={session.role === 'solo'} />
    </Card>
  );
}

function Bet({ view, session }: Props) {
  const placed = view.me.bet;
  const bet = (v: number) => { if (placed === undefined && view.me.free.includes(v)) session.bet(v); };
  useKeys((k) => { if (/^\d$/.test(k)) bet(k === '0' ? 10 : Number(k)); });
  return (
    <section>
      <h1 className="question">Ile punktów stawiasz na to pytanie?</h1>
      <p className="muted center">Każdej wartości użyjesz tylko raz.</p>
      <div className="values">
        {VALUES.map((v) => (
          <button key={v} className={placed === v ? 'value chosen' : 'value'} disabled={placed !== undefined || !view.me.free.includes(v)}
            onClick={() => bet(v)} aria-label={`Postaw ${v} pkt`}>{v}</button>
        ))}
      </div>
      <p className="muted center" role="status">{placed !== undefined ? 'Czekamy na pozostałych graczy…' : '\u00a0'}</p>
    </section>
  );
}

function Ask({ view, session }: Props) {
  const { question, correct, me } = view;
  const reveal = view.phase === 'reveal';
  const answered = me.answer !== undefined;
  const pick = (i: number) => { if (!reveal && !answered && question && i >= 0 && i < question.options.length) session.answer(i); };
  useKeys((k) => { pick(/^[1-4]$/.test(k) ? Number(k) - 1 : k.length === 1 ? LETTERS.indexOf(k) : -1); });
  if (!question) return null;
  const good = reveal && me.answer === correct;
  return (
    <section>
      <h1 className="question">{question.q}</h1>
      <p className="center"><span className="stake">Stawka: {me.bet} pkt</span></p>
      <div className="options">
        {question.options.map((o, i) => {
          const cls = reveal ? (i === correct ? ' good' : i === me.answer ? ' bad' : ' dim') : i === me.answer ? ' chosen' : '';
          return (
            <button key={i} className={`option${cls}`} disabled={reveal || answered} onClick={() => pick(i)}>
              <kbd>{LETTERS[i]}</kbd><span>{o}</span>
              {reveal && i === correct && <span className="mark" aria-label="poprawna">✓</span>}
              {reveal && i !== correct && i === me.answer && <span className="mark" aria-label="błędna">✗</span>}
            </button>
          );
        })}
      </div>
      <p className={reveal ? (good ? 'verdict win' : 'verdict lose') : 'verdict muted'} role="status">
        {reveal ? (good ? `Dobrze! +${me.bet} pkt` : me.answer === null ? 'Czas minął. 0 pkt' : 'Niestety, 0 pkt')
          : answered ? 'Czekamy na pozostałych graczy…' : '\u00a0'}
      </p>
      {reveal && view.why && (
        <aside className="why"><h2>Czy wiesz, że…</h2><p>{view.why}</p></aside>
      )}
      {reveal && session.next && (
        <button className="primary full" autoFocus onClick={() => session.next?.()}>
          {view.round + 1 === view.total ? 'Zobacz wynik →' : 'Następna runda →'}
        </button>
      )}
    </section>
  );
}

function Scoreboard({ view, solo }: { view: GameView; solo: boolean }) {
  if (solo) return <p className="score">Wynik: <strong>{view.players[0].score}</strong> pkt</p>;
  const reveal = view.phase === 'reveal';
  const status = (p: PlayerView) => {
    if (!p.connected) return <span className="muted">rozłączony</span>;
    if (reveal) {
      const ok = p.answer === view.correct;
      return <span className={ok ? 'win' : 'lose'}>{p.answer === null ? 'brak odpowiedzi' : view.question?.options[p.answer ?? 0]} · {ok ? `+${p.bet}` : `0 (stawka ${p.bet})`}</span>;
    }
    return <span className="muted">{p.ready ? '✓ gotowe' : 'myśli…'}</span>;
  };
  return (
    <ul className="players board" aria-label="Wyniki">
      {view.players.map((p) => (
        <li key={p.id} className={p.id === view.me.id ? 'me' : ''}>
          <span className="who">{p.name}</span>{status(p)}<strong>{p.score}</strong>
        </li>
      ))}
    </ul>
  );
}

function Results({ view, session, onExit }: Props) {
  const solo = session.role === 'solo';
  const me = view.players.find((p) => p.id === view.me.id)!;
  const max = (view.total * (view.total + 1)) / 2;
  const [record] = useState(() => solo && saveBest(me.score));
  const winners = view.players.filter((p) => p.place === 1);
  const title = solo ? `${me.score} / ${max} pkt`
    : me.place === 1 ? (winners.length > 1 ? 'Remis na szczycie!' : 'Wygrywasz!') : `Zajmujesz ${me.place}. miejsce`;
  return (
    <Card wide>
      <Back onClick={onExit}>Na start</Back>
      <div className="logo" aria-hidden="true">{me.place === 1 && (!solo || record) ? '🏆' : '🏁'}</div>
      <h1 className="question">{title}</h1>
      {solo ? <p className="muted center">{record ? 'To Twój nowy rekord!' : `Twój rekord: ${getBest()} pkt`}</p> : (
        <ol className="players board">
          {view.players.map((p) => (
            <li key={p.id} className={p.id === me.id ? 'me' : ''}><span className="who">{p.place}. {p.name}</span><strong>{p.score} pkt</strong></li>
          ))}
        </ol>
      )}
      {session.start ? <button className="primary full" onClick={() => session.start?.()}>Zagraj ponownie</button>
        : <p className="muted center">Gospodarz może rozpocząć kolejną grę.</p>}
      <h2>Podsumowanie rund</h2>
      <ol className="history">
        {view.history?.map((h, i) => (
          <li key={i}>
            <div className="historytop"><CategoryPill id={h.cat} /><span className={h.good ? 'win' : 'lose'}>{h.good ? `+${h.bet}` : `0 z ${h.bet}`}</span></div>
            <p>{h.q}</p>
            <p className="win">✓ {h.correct}</p>
            {!h.good && <p className="lose">✗ {h.mine ?? 'brak odpowiedzi'}</p>}
            <p className="muted">{h.why}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
