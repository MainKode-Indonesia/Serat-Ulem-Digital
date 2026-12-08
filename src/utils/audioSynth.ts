// Ambient Web Audio API synthesizer for warm, minimalist acoustic wedding music
// Generates a gentle slow arpeggiated progression without external audio dependencies.

class AmbientWeddingAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private isPlaying = false;
  private volume = 0.45;
  private step = 0;

  // Serene Fmaj7 - Cmaj7 - Dm9 - Bbmaj7 progression (frequencies in Hz)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63, 440.0], // Fmaj7
    [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
  ];

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playNote(freq: number, startTime: number, duration: number, peakGain: number) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(startTime);
    subOsc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    subOsc.stop(startTime + duration + 0.05);
  }

  private scheduleBar() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const chord = this.chords[this.step % this.chords.length];
    const arpPattern = [0, 2, 1, 3, 4, 2, 3, 1];
    const noteGap = 0.55;

    // Soft sustained bass pad
    this.playNote(chord[0], now, 4.4, 0.24);

    // Gentle piano/harp arpeggio
    arpPattern.forEach((idx, i) => {
      const freq = chord[idx];
      this.playNote(freq, now + i * noteGap, 2.2, 0.14);
    });

    this.step += 1;
  }

  public start() {
    if (this.isPlaying) return;
    this.ensureContext();
    this.isPlaying = true;
    this.scheduleBar();
    this.timerId = window.setInterval(() => {
      this.scheduleBar();
    }, 4400);
  }

  public pause() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public setVolume(nextVolume: number) {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const weddingAudio = new AmbientWeddingAudio();
