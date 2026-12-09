export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private cicadaGain: GainNode | null = null;
  private muted = false;
  private bgmEnabled = true;
  private unlocked = false;
  private bgmTimer: number | null = null;
  private noteIndex = 0;

  // Melancholic Steins;Gate-inspired Gate of Steiner / Believe Me arpeggio (original synthesis)
  private readonly bgmNotes = [
    293.66, 349.23, 440.0, 523.25, 440.0, 349.23,
    261.63, 329.63, 392.0, 493.88, 392.0, 329.63,
    220.0, 261.63, 329.63, 440.0, 329.63, 261.63,
    233.08, 293.66, 349.23, 440.0, 349.23, 293.66
  ];

  public unlock(): void {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.14 : 0;
      this.bgmGain.connect(this.masterGain);

      this.setupCicadaBed();
      this.startBgmLoop();
      this.unlocked = true;
    } catch {
      // AudioContext unavailable
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.05);
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.14 : 0, this.ctx.currentTime, 0.15);
    }
  }

  public updateAmbience(isDaytime: boolean, isIndoors: boolean): void {
    if (!this.cicadaGain || !this.ctx) return;
    const target = !isIndoors && isDaytime ? 0.045 : isIndoors ? 0.004 : 0.012;
    this.cicadaGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  private setupCicadaBed(): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Rhythmic Tokyo summer cicada amplitude modulation
      const t = i / this.ctx.sampleRate;
      const env = 0.5 + 0.5 * Math.sin(t * Math.PI * 14);
      data[i] = (Math.random() * 2 - 1) * env * 0.6;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 4350;
    filter.Q.value = 4.2;

    this.cicadaGain = this.ctx.createGain();
    this.cicadaGain.gain.value = 0.03;

    noise.connect(filter);
    filter.connect(this.cicadaGain);
    this.cicadaGain.connect(this.masterGain);
    noise.start();
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || !this.bgmGain || !this.bgmEnabled || this.muted || this.ctx.state !== 'running') return;
      const freq = this.bgmNotes[this.noteIndex % this.bgmNotes.length];
      this.noteIndex++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 1.0);
    }, 520);
  }

  public playTone(freq: number, duration = 0.14, type: OscillatorType = 'sine', volume = 0.18, slideTo?: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPhoneOpen(): void {
    this.playTone(980, 0.06, 'square', 0.09);
    setTimeout(() => this.playTone(1320, 0.08, 'square', 0.08), 55);
  }

  public playEmailChime(): void {
    this.playTone(880, 0.09, 'triangle', 0.14);
    setTimeout(() => this.playTone(1174, 0.12, 'triangle', 0.14), 90);
    setTimeout(() => this.playTone(1568, 0.18, 'triangle', 0.14), 180);
  }

  public playCrtClick(): void {
    this.playTone(110, 0.18, 'sawtooth', 0.22, 55);
    setTimeout(() => this.playTone(2400, 0.08, 'sine', 0.06), 60);
  }

  public playGachapon(): void {
    this.playTone(520, 0.07, 'triangle', 0.16);
    setTimeout(() => this.playTone(680, 0.07, 'triangle', 0.16), 90);
    setTimeout(() => this.playTone(1040, 0.18, 'sine', 0.18), 190);
  }

  public playReadingSteiner(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;

    // Deep time-warp sub drop + high-frequency Kerr crackle sweep
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 1.3);
    subGain.gain.setValueAtTime(0.35, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.5);

    const high = this.ctx.createOscillator();
    const highGain = this.ctx.createGain();
    high.type = 'sine';
    high.frequency.setValueAtTime(2200, now);
    high.frequency.exponentialRampToValueAtTime(280, now + 1.1);
    highGain.gain.setValueAtTime(0.16, now);
    highGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    high.connect(highGain);
    highGain.connect(this.masterGain);
    high.start(now);
    high.stop(now + 1.2);
  }

  public playQuestComplete(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.15), idx * 95);
    });
  }
}

export const audioEngine = new AudioEngine();

