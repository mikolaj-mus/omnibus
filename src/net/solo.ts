import { createGame, giveAnswer, placeBet, viewFor } from '../game/engine';
import { drawForGame } from '../game/questions';
import { Runner } from '../game/runner';
import { Base, type Session } from './session';

export class SoloSession extends Base implements Session {
  readonly role = 'solo';
  readonly code = null;
  private runner!: Runner;
  constructor(private cats: number[], private timed: boolean) { super(); this.start(); }
  start() {
    this.runner?.stop();
    this.runner = new Runner(createGame(drawForGame(this.cats), [{ id: 'ja', name: 'Ty' }]), this.timed, () => this.sync(), false);
    this.sync();
  }
  private sync() {
    this.state = { kind: 'game', view: viewFor(this.runner.game, 'ja'), clock: this.runner.clock() };
    this.emit();
  }
  bet(v: number) { this.runner.update((g) => placeBet(g, 'ja', g.round, v)); }
  answer(i: number) { this.runner.update((g) => giveAnswer(g, 'ja', g.round, i)); }
  next() { if (this.runner.game.phase === 'reveal') this.runner.next(); }
  leave() { this.runner.stop(); }
}
