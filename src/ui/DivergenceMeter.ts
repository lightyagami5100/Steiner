export class DivergenceMeterWidget {
  private container: HTMLElement;
  private tubes: HTMLElement[] = [];
  private currentString = '1.130426';
  private animTimer: number | null = null;

  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'nixie-rack';
    this.container.title = 'Divergence Meter (Future Gadget — 1.048596% = Steins Gate)';

    for (let i = 0; i < 8; i++) {
      const tube = document.createElement('div');
      tube.className = i === 1 ? 'nixie-tube dot' : 'nixie-tube';
      this.container.appendChild(tube);
      this.tubes.push(tube);
    }

    const pct = document.createElement('span');
    pct.className = 'nixie-pct';
    pct.textContent = '%';
    this.container.appendChild(pct);

    parent.appendChild(this.container);
    this.renderDigits(this.currentString);
  }

  private renderDigits(value: string): void {
    const chars = value.padEnd(8, '0').slice(0, 8).split('');
    chars.forEach((ch, idx) => {
      if (this.tubes[idx]) {
        this.tubes[idx].textContent = ch;
      }
    });
  }

  public setDivergence(target: string, animate = true): void {
    if (this.animTimer !== null) {
      window.clearInterval(this.animTimer);
      this.animTimer = null;
    }
    this.currentString = target;

    if (!animate) {
      this.renderDigits(target);
      return;
    }

    let ticks = 0;
    this.animTimer = window.setInterval(() => {
      ticks++;
      if (ticks >= 18) {
        if (this.animTimer !== null) window.clearInterval(this.animTimer);
        this.animTimer = null;
        this.renderDigits(target);
        return;
      }
      const scrambled = target
        .split('')
        .map((c, idx) => (idx === 1 ? '.' : ticks > 10 + idx ? c : String(Math.floor(Math.random() * 10))))
        .join('');
      this.renderDigits(scrambled);
    }, 55);
  }
}

