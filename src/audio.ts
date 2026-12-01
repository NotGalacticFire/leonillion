import { loadPrefs, savePrefs } from './game/storage.ts';

class RadioAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted = loadPrefs().muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    savePrefs({ muted: this.muted });
    return this.muted;
  }

  /**
   * Call synchronously inside the first user gesture (e.g. Start tap)
   * so browsers unlock WebAudio for later playback.
   */
  unlock(): void {
    if (typeof window === 'undefined') return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!this.ctx) {
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore environments without audio hardware.
    }
  }

  /**
   * Subtle ascending radar/FM milestone blip as the Leonida Heat Run crosses each rarity zone.
   */
  playZoneTick(zoneIndex: number): void {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const freqs = [440, 587.33, 783.99, 1046.5];
      const freq = freqs[Math.max(0, Math.min(freqs.length - 1, zoneIndex))];

      const osc = ctx.createOscillator();
      osc.type = zoneIndex >= 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.065);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(zoneIndex >= 2 ? 0.08 : 0.055, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // Non-fatal.
    }
  }

  /**
   * Synthesized pirate-radio star chirp:
   * 120ms bandpassed noise burst + two crisp square beeps (1100 Hz then 1650 Hz).
   */
  playStarChirp(): void {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;

      // 1. 120ms bandpassed radio static squelch
      const sampleRate = ctx.sampleRate;
      const noiseDuration = 0.12;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * noiseDuration), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.Q.setValueAtTime(3.2, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + noiseDuration);

      noiseSrc.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + noiseDuration);

      // 2. Two square-wave dispatch beeps (1100 Hz -> 1650 Hz, 70ms each)
      const beeps = [
        { freq: 1100, start: now + 0.085, dur: 0.07 },
        { freq: 1650, start: now + 0.165, dur: 0.075 },
      ];

      for (const beep of beeps) {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(beep.freq, beep.start);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, beep.start);
        gain.gain.linearRampToValueAtTime(0.11, beep.start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, beep.start + beep.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(beep.start);
        osc.stop(beep.start + beep.dur + 0.01);
      }
    } catch {
      // Non-fatal if audio output is restricted.
    }
  }
}

export const radioAudio = new RadioAudio();
