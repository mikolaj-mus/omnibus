import { ANSWER_MS, BET_MS, REVEAL_MS, advance, everyoneReady, type Game } from './engine';

/** Prowadzi grę w czasie: pilnuje limitów i przejść między fazami. */
export class Runner {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private deadline: number | null = null;

  constructor(public game: Game, private timed: boolean, private onChange: () => void, private autoNext = true) { this.arm(); }

  private limit(): number | null {
    if (!this.timed) return null;
    if (this.game.phase === 'reveal' && !this.autoNext) return null;
    return { bet: BET_MS, answer: ANSWER_MS, reveal: REVEAL_MS, end: null }[this.game.phase];
  }

  private arm() {
    clearTimeout(this.timer);
    const ms = this.limit();
    this.deadline = ms === null ? null : Date.now() + ms;
    if (ms !== null) this.timer = setTimeout(() => this.next(), ms);
  }

  clock(): { left: number; limit: number } | null {
    const limit = this.limit();
    return limit === null || this.deadline === null ? null : { left: Math.max(0, this.deadline - Date.now()), limit };
  }

  update(fn: (g: Game) => Game) {
    const g = fn(this.game);
    if (g === this.game) return;
    this.game = g;
    if (everyoneReady(g)) this.next();
    else this.onChange();
  }

  next() {
    this.game = advance(this.game);
    this.arm();
    this.onChange();
  }

  stop() { clearTimeout(this.timer); }
}
