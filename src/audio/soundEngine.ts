/**
 * Procedural Web Audio API sound engine for Las Vegas Roulette.
 * Produces realistic rolling ball hum, deflector ticks, pocket fret clacks,
 * and discreet luxury win/respin chimes without external audio files.
 */
class RouletteSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private rollGain: GainNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private rollSource: AudioBufferSourceNode | null = null;

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stopBallRoll();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public startBallRoll(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopBallRoll();

    // Generate 2-second looping brown/pink noise buffer simulating ivory ball rolling on mahogany track
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.2;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.25);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.rollSource = source;
    this.rollFilter = filter;
    this.rollGain = gain;
  }

  public updateBallRoll(speedRatio: number, onTrack: boolean): void {
    if (!this.enabled || !this.ctx || !this.rollGain || !this.rollFilter) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const targetGain = onTrack ? 0.02 + clamped * 0.085 : 0.0001;
    const targetFreq = 260 + clamped * 480;
    this.rollGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.rollFilter.frequency.setTargetAtTime(targetFreq, now, 0.06);
  }

  public stopBallRoll(): void {
    if (this.rollGain && this.ctx) {
      try {
        this.rollGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
    if (this.rollSource) {
      const src = this.rollSource;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }, 120);
    }
    this.rollSource = null;
    this.rollFilter = null;
    this.rollGain = null;
  }

  public playDeflectorHit(intensity = 0.7): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const amp = Math.max(0.02, Math.min(0.18, intensity * 0.14));

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const baseFreq = 1950 + Math.random() * 550;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.042);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playPocketClack(intensity = 0.6): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const amp = Math.max(0.02, Math.min(0.2, intensity * 0.16));

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const freq = 1050 + Math.random() * 420;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playWinChime(color: 'red' | 'black'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Warm casino luxury triad/ninth arpeggio
    const notes =
      color === 'red'
        ? [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
        : [440.0, 554.37, 659.25, 880.0]; // A4 C#5 E5 A5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.0001, start);
      overGain.gain.linearRampToValueAtTime(0.022, start + 0.02);
      overGain.gain.exponentialRampToValueAtTime(0.0005, start + 0.45);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.9);
      overtone.stop(start + 0.5);
    });
  }

  public playZeroRespinChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66]; // D5 F#5 A5 D6
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }
}

export const soundEngine = new RouletteSoundEngine();
