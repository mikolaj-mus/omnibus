import { useState } from 'react';
import { MAX_PLAYERS } from '../game/engine';
import type { RoomState } from '../net/protocol';
import type { Session } from '../net/session';
import { Back, Card, CategoryPill, Logo } from '../ui';
import { ALL_CATS, CategoryPicker } from './Setup';

type LobbyState = Extract<RoomState, { kind: 'lobby' }>;

export function Lobby({ session, lobby, onExit }: { session: Session; lobby: LobbyState; onExit: () => void }) {
  const [note, setNote] = useState('');
  const code = session.code ?? '';
  const online = location.protocol.startsWith('http');
  const link = online ? `${location.origin}${location.pathname}#/pokoj/${code}` : '';
  const host = session.role === 'host';
  const all = lobby.cats.length === 0 || lobby.cats.length === ALL_CATS.length;

  const copy = async () => {
    try { await navigator.clipboard.writeText(link || code); setNote('Skopiowano!'); }
    catch { setNote('Nie udało się skopiować. Zaznacz i skopiuj ręcznie.'); }
  };
  const invite = async () => {
    if (!link || !navigator.share) return copy();
    try { await navigator.share({ title: 'Omnibus', text: 'Zagraj ze mną w Omnibus!', url: link }); } catch { /* anulowano */ }
  };

  return (
    <Card wide={host}>
      <Back onClick={onExit}>Opuść pokój</Back>
      <Logo />
      <p className="roomcode" aria-label={`Kod pokoju ${code}`}>{code}</p>
      {link ? (
        <div className="link"><span>{link}</span><button onClick={copy} aria-label="Kopiuj link do gry">⧉</button></div>
      ) : (
        <p className="muted center">Podaj znajomym ten kod. Mogą go wpisać w opcji „Mam kod pokoju”.</p>
      )}
      <button className="accent full" onClick={invite}>{link ? 'Zaproś znajomych' : 'Kopiuj kod'}</button>
      <p className="note" role="status">{note}</p>

      <h2>Gracze ({lobby.players.length}/{MAX_PLAYERS})</h2>
      <ul className="players">
        {lobby.players.map((p) => (
          <li key={p.id}>
            <span>{p.name}{p.id === lobby.me && <em> (Ty)</em>}</span>
            {p.host ? <span className="muted">gospodarz</span>
              : host && <button className="mini" onClick={() => session.kick?.(p.id)} aria-label={`Usuń gracza ${p.name}`}>Usuń</button>}
          </li>
        ))}
      </ul>

      <h2>Kategorie</h2>
      {host ? <CategoryPicker value={all ? [] : lobby.cats} onChange={(c) => session.setCats?.(c)} />
        : <div className="cats static">{all ? <span className="pill">Wszystkie</span> : lobby.cats.map((c) => <CategoryPill key={c} id={c} />)}</div>}

      {host ? (
        <button className="primary full" disabled={lobby.players.length < 2} onClick={() => session.start?.()}>
          {lobby.players.length < 2 ? 'Czekamy na drugiego gracza…' : 'Rozpocznij grę →'}
        </button>
      ) : <p className="muted center" role="status">Czekamy, aż gospodarz rozpocznie grę…</p>}
    </Card>
  );
}
