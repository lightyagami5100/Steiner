export type WeatherType = 'clear' | 'haze' | 'rain';
export type WeatherMode = 'auto' | WeatherType;

export interface WeatherState {
  current: WeatherType;
  target: WeatherType;
  mode: WeatherMode;
  rainIntensity: number; // 0..1
  wetness: number; // 0..1
  overcast: number; // 0..1
  thunderFlash: number; // 0..1
  thunderTriggered: boolean;
}

export class WeatherSystem {
  private current: WeatherType = 'clear';
  private target: WeatherType = 'clear';
  private mode: WeatherMode = 'auto';
  private phaseTimer = 0;
  private nextPhaseDuration = 160;
  private rainIntensity = 0;
  private wetness = 0;
  private overcast = 0;
  private thunderTimer = 18;
  private thunderFlash = 0;

  public setMode(mode: WeatherMode): void {
    this.mode = mode;
    if (mode !== 'auto') {
      this.target = mode;
      this.current = mode;
    } else {
      this.phaseTimer = 0;
    }
  }

  public getMode(): WeatherMode {
    return this.mode;
  }

  public cycleWeather(): WeatherMode {
    const order: WeatherMode[] = ['auto', 'clear', 'haze', 'rain'];
    const idx = order.indexOf(this.mode);
    const next = order[(idx + 1) % order.length];
    this.setMode(next);
    return next;
  }

  public getState(): WeatherState {
    return {
      current: this.current,
      target: this.target,
      mode: this.mode,
      rainIntensity: this.rainIntensity,
      wetness: this.wetness,
      overcast: this.overcast,
      thunderFlash: this.thunderFlash,
      thunderTriggered: false
    };
  }

  public update(dt: number, isOutdoor: boolean): WeatherState {
    if (this.mode === 'auto') {
      this.phaseTimer += dt;
      if (this.phaseTimer >= this.nextPhaseDuration) {
        this.phaseTimer = 0;
        if (this.target === 'clear') {
          this.target = 'haze';
          this.nextPhaseDuration = 115;
        } else if (this.target === 'haze') {
          this.target = Math.random() < 0.72 ? 'rain' : 'clear';
          this.nextPhaseDuration = this.target === 'rain' ? 95 : 150;
        } else {
          this.target = 'clear';
          this.nextPhaseDuration = 175;
        }
      }
    }

    const goalRain = this.target === 'rain' ? 1 : 0;
    const goalOvercast = this.target === 'rain' ? 1 : this.target === 'haze' ? 0.42 : 0;
    const rate = dt * 0.14;

    this.rainIntensity += (goalRain - this.rainIntensity) * Math.min(1, rate * 2.2);
    this.overcast += (goalOvercast - this.overcast) * Math.min(1, rate * 2.0);

    // Ground stays wet longer after rain stops
    const wetRate = this.rainIntensity > 0.2 ? dt * 0.18 : dt * 0.04;
    const goalWet = this.rainIntensity > 0.15 ? 1 : 0;
    this.wetness += (goalWet - this.wetness) * Math.min(1, wetRate);

    if (this.rainIntensity > 0.5) {
      this.current = 'rain';
    } else if (this.overcast > 0.25) {
      this.current = 'haze';
    } else {
      this.current = 'clear';
    }

    let thunderTriggered = false;
    this.thunderFlash = Math.max(0, this.thunderFlash - dt * 2.8);
    if (isOutdoor && this.rainIntensity > 0.65) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 16 + Math.random() * 20;
        this.thunderFlash = 0.95;
        thunderTriggered = true;
      }
    }

    return {
      current: this.current,
      target: this.target,
      mode: this.mode,
      rainIntensity: this.rainIntensity,
      wetness: this.wetness,
      overcast: this.overcast,
      thunderFlash: this.thunderFlash,
      thunderTriggered
    };
  }
}
