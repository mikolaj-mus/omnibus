import { useEffect, useReducer, useState } from 'react';
import { GuestSession, savedSeat } from './net/guest';
import { HostSession } from './net/host';
import { SoloSession } from './net/solo';
import { cleanCode } from './net/protocol';
import type { Session } from './net/session';
import { Back, Card, ERRORS, Logo } from './ui';
import { Home } from './screens/Home';
import { HostSetup, Join, SoloSetup } from './screens/Setup';
import { Lobby } from './screens/Lobby';
import { GameScreen } from './screens/Game';

const codeFromHash = () => /^#\/pokoj\/([A-Za-z0-9]+)/.exec(location.hash)?.[1];
const clearHash = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };

type Screen = { at: 'home' | 'solo' | 'host' } | { at: 'join'; code: string };
const initialScreen = (): Screen => {
  const code = codeFromHash();
  return code ? { at: 'join', code: cleanCode(code) } : { at: 'home' };
};

export function App() {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [session, setSession] = useState<Session | null>(() => {
    // Odświeżenie strony w trakcie gry: wracamy na swoje miejsce.
    const code = codeFromHash();
    const seat = code ? savedSeat(cleanCode(code)) : null;
    return code && seat ? new GuestSession(cleanCode(code), seat.name) : null;
  });
  const [cats, setCats] = useState<number[]>([]);
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  useEffect(() => { if (!session) return; const off = session.subscribe(redraw); redraw(); return off; }, [session]);
  useEffect(() => {
    const onHash = () => {
      const code = codeFromHash();
      if (code && !session) setScreen({ at: 'join', code: cleanCode(code) });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [session]);

  const exit = () => { session?.leave(); setSession(null); clearHash(); setScreen({ at: 'home' }); };
  const home = () => { clearHash(); setScreen({ at: 'home' }); };

  if (session) {
    if (session.error) {
      return (
        <Card>
          <Logo />
          <p className="notice" role="alert">{ERRORS[session.error] ?? ERRORS.closed}</p>
          <button className="primary" onClick={exit}>Wróć na start</button>
        </Card>
      );
    }
    if (!session.state) {
      return (
        <Card>
          <Back onClick={exit}>Anuluj</Back>
          <Logo />
          <p className="muted center" role="status">{session.role === 'host' ? 'Tworzę pokój…' : 'Łączę z pokojem…'}</p>
        </Card>
      );
    }
    return (
      <>
        {session.reconnecting && <div className="banner" role="status">Utracono połączenie. Łączę ponownie…</div>}
        {session.state.kind === 'lobby'
          ? <Lobby session={session} lobby={session.state} onExit={exit} />
          : <GameScreen session={session} view={session.state.view} clock={session.state.clock} onExit={exit} />}
      </>
    );
  }

  switch (screen.at) {
    case 'home': return <Home cats={cats} onCats={setCats} go={(at) => setScreen(at === 'join' ? { at, code: '' } : { at })} />;
    case 'solo': return <SoloSetup cats={cats} onCats={setCats} onBack={home} onStart={(timed) => setSession(new SoloSession(cats, timed))} />;
    case 'host': return <HostSetup onBack={home} onStart={(name) => setSession(new HostSession(name, cats))} />;
    case 'join':
      return (
        <Join key={screen.code} code={screen.code} onBack={home} onStart={(code, name) => {
          history.replaceState(null, '', `#/pokoj/${code}`);
          setSession(new GuestSession(code, name));
        }} />
      );
  }
}
