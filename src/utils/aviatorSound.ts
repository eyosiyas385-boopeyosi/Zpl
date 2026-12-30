/**
 * Studio-grade Web Audio engine for Aviator:
 * - Lookahead-scheduled 100 BPM chill ambient lounge music loop
 *   (warm filtered synth pad + glassy arpeggio pluck + sub bass + subtle flight pulse)
 * - Dynamic volume ducking on crash
 * - Filtered-noise takeoff & dramatic turbine fly-away whoosh
 * - Crisp cashout chime & subtle bet click
 * Zero external audio files; safely no-ops without AudioContext.
 */

interface ChordStep {
  pad: number[]; // Hz
  bass: number;  // Hz
  arp: number[]; // 8 eighth-note Hz frequencies per bar
}

// Relaxing minor-7th Aviator-style chord progression: Am7 -> Fmaj7 -> Dm7 -> Em7
const CHORDS: ChordStep[] = [
  {
    pad: [220.0, 261.63, 329.63, 392.0],
    bass: 55.0,
    arp: [440.0, 523.25, 659.25, 523.25, 783.99, 659.25, 523.25, 392.0],
  },
  {
    pad: [174.61, 220.0, 261.63, 329.63],
    bass: 43.65,
    arp: [349.23, 440.0, 523.25, 440.0, 659.25, 523.25, 440.0, 329.63],
  },
  {
    pad: [146.83, 174.61, 220.0, 261.63],
    bass: 73.42,
    arp: [293.66, 349.23, 440.0, 349.23, 523.25, 440.0, 349.23, 261.63],
  },
  {
    pad: [164.81, 196.0, 246.94, 293.66],
    bass: 82.41,
    arp: [329.63, 392.0, 493.88, 392.0, 587.33, 493.88, 392.0, 293.66],
  },
];

const EIGHTH_SEC = 0.3; // 100 BPM eighth-note (600ms beat / 2)

class AviatorSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private active = false;
  private isFlying = false;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(on ? 0.9 : 0.0001, this.ctx.currentTime, 0.04);
    }
    if (!on) {
      this.stopMusicLoop();
    } else if (this.active && this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  public setSessionActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.isFlying = false;
      this.stopMusicLoop();
    } else if (this.enabled && this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  public setFlying(flying: boolean): void {
    this.isFlying = flying;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? 0.9 : 0.0001;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.65;
        this.musicGain.connect(this.masterGain);

        // Pre-build 2s white noise buffer for takeoff/crash/hi-hat effects
        const length = Math.floor(this.ctx.sampleRate * 2);
        this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.enabled && this.active) {
      this.startMusicLoop();
    }
  }

  private startMusicLoop(): void {
    if (!this.ctx || !this.musicGain || !this.enabled || !this.active) return;
    if (this.schedulerId !== null) return;

    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.enabled || !this.active) {
        this.stopMusicLoop();
        return;
      }
      const lookahead = 0.14;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        this.scheduleStep(this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += EIGHTH_SEC;
        this.stepIndex = (this.stepIndex + 1) % (CHORDS.length * 8);
      }
    }, 55);
  }

  private stopMusicLoop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.musicGain) return;
    const barIdx = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = CHORDS[barIdx];

    // On downbeat of each bar: warm filtered synth pad + smooth sub bass
    if (beatInBar === 0) {
      const barDur = EIGHTH_SEC * 8;
      this.playPadChord(chord.pad, time, barDur);
      this.playSubBass(chord.bass, time, barDur);
    }

    // Glassy marimba / electric-piano pluck arpeggio on every eighth note
    const noteFreq = chord.arp[beatInBar];
    const accent = beatInBar === 0 || beatInBar === 4 ? 1.0 : 0.72;
    this.playArpPluck(noteFreq, time, accent * (this.isFlying ? 1.15 : 0.85));

    // Whisper-light brushed hi-hat pulse while plane is in flight
    if (this.isFlying && beatInBar % 2 === 1) {
      this.playSoftHat(time);
    }
  }

  private playPadChord(freqs: number[], start: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, start);
      filter.frequency.linearRampToValueAtTime(this.isFlying ? 880 : 640, start + dur * 0.5);
      filter.frequency.linearRampToValueAtTime(480, start + dur);

      const chordGain = this.ctx.createGain();
      chordGain.gain.setValueAtTime(0.0001, start);
      chordGain.gain.linearRampToValueAtTime(0.055, start + 0.45);
      chordGain.gain.linearRampToValueAtTime(0.042, start + dur - 0.35);
      chordGain.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.12);

      filter.connect(chordGain);
      chordGain.connect(this.musicGain);

      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, start);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.16);
      });
    } catch {
      // Ignore audio errors
    }
  }

  private playSubBass(freq: number, start: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.095, start + 0.18);
      gain.gain.linearRampToValueAtTime(0.065, start + dur - 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.08);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + dur + 0.1);
    } catch {
      // Ignore
    }
  }

  private playArpPluck(freq: number, start: number, scale: number): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(650, start + 0.26);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.048 * scale, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + 0.36);
    } catch {
      // Ignore
    }
  }

  private playSoftHat(start: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6800, start);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.014, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(start, Math.random() * 0.5, 0.05);
    } catch {
      // Ignore
    }
  }

  private duckMusic(durationSec: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    this.musicGain.gain.linearRampToValueAtTime(0.65, now + durationSec);
  }

  public playBetClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.055);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore
    }
  }

  public playTakeoff(): void {
    this.isFlying = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      // Soft rising airy swoosh
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.4;
        filter.frequency.setValueAtTime(240, now);
        filter.frequency.exponentialRampToValueAtTime(1100, now + 0.45);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.055, now + 0.14);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
        src.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain);
        src.start(now, 0, 0.55);
      }

      // Subtle crystalline start chime
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.24);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // Ignore
    }
  }

  public playCashout(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const notes = [587.33, 880.0, 1174.66]; // D5 -> A5 -> D6 chime
      notes.forEach((freq, idx) => {
        if (!this.masterGain) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.06;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.11, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.34);
      });
    } catch {
      // Ignore
    }
  }

  /** Dramatic Aviator-style sweeping fly-away jet whoosh heard in video (00:06-00:08, 00:41-00:43). */
  public playCrash(): void {
    this.isFlying = false;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      this.duckMusic(0.95);

      // Sweeping jet air whoosh
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx!.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.6;
        filter.frequency.setValueAtTime(1450, now);
        filter.frequency.exponentialRampToValueAtTime(180, now + 0.65);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        src.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain);
        src.start(now, 0.2, 0.75);
      }

      // Falling turbine Doppler body
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.56);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(720, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 0.56);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.085, now + 0.06);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

      osc.connect(lp);
      lp.connect(oscGain);
      oscGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.64);
    } catch {
      // Ignore
    }
  }

  public updateFlightHum(_active: boolean, _multiplier: number): void {
    // Kept for backwards compatibility; music + filtered takeoff/crash whoosh drive the soundtrack cleanly.
  }

  public stopFlightHum(): void {
    this.isFlying = false;
  }
}

export const aviatorSound = new AviatorSoundEngine();
