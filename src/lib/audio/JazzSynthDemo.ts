import type { AudioAnalyzer } from './AudioAnalyzer';

export type JazzGrooveId = 'midnight-quartet' | 'blue-note-swing' | 'cosmic-fusion';

export interface JazzGrooveInfo {
  id: JazzGrooveId;
  name: string;
  bpm: number;
  description: string;
}

export const JAZZ_GROOVES: JazzGrooveInfo[] = [
  { id: 'midnight-quartet', name: 'Midnight Quartet', bpm: 78, description: 'Smoky D-minor ballad with Rhodes chords, walking bass & soft brushes' },
  { id: 'blue-note-swing', name: 'Blue Note Swing', bpm: 132, description: 'Classic swung ride cymbal, walking upright bass & bebop horn line' },
  { id: 'cosmic-fusion', name: 'Cosmic Fusion', bpm: 112, description: 'Electric jazz-fusion groove with syncopated bass, Rhodes & brass swells' },
];

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// Chord voicings & walking basslines per groove (MIDI note numbers)
const GROOVE_DATA: Record<JazzGrooveId, {
  bpm: number;
  swing: number;
  chords: number[][];
  bass: number[];
  lead: Array<number | null>;
}> = {
  'midnight-quartet': {
    bpm: 78,
    swing: 0.14,
    // Dm9 -> G13 -> Cmaj9 -> A7alt
    chords: [
      [57, 60, 64, 65],
      [53, 59, 62, 64],
      [55, 59, 62, 64],
      [55, 58, 61, 65],
    ],
    bass: [38, 41, 45, 43, 43, 47, 50, 48, 36, 40, 43, 47, 45, 43, 40, 39],
    lead: [69, null, 72, 74, null, 72, 69, null, 67, null, 65, 64, null, 62, null, 61],
  },
  'blue-note-swing': {
    bpm: 132,
    swing: 0.22,
    // Fm9 -> Bb13 -> Ebmaj9 -> C7#9
    chords: [
      [56, 60, 63, 67],
      [56, 58, 62, 67],
      [55, 58, 62, 65],
      [52, 58, 62, 63],
    ],
    bass: [41, 44, 46, 47, 46, 44, 41, 38, 39, 43, 46, 49, 48, 46, 43, 40],
    lead: [72, 75, null, 77, 79, null, 75, 72, 74, null, 70, 67, 69, 72, 70, null],
  },
  'cosmic-fusion': {
    bpm: 112,
    swing: 0.06,
    // Em11 -> Cmaj7#11 -> Am9 -> B7#5
    chords: [
      [55, 59, 62, 66],
      [55, 59, 62, 66],
      [52, 55, 59, 64],
      [51, 55, 57, 63],
    ],
    bass: [40, 40, 43, 47, 36, 36, 42, 47, 45, 45, 48, 52, 47, 50, 45, 43],
    lead: [76, null, 74, 71, 73, null, 78, 76, 72, 74, 76, null, 75, null, 71, 69],
  },
};

export class JazzSynthDemo {
  private analyzer: AudioAnalyzer;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private groove: JazzGrooveId = 'midnight-quartet';
  private playing = false;
  private timerId: number | null = null;
  private step = 0;
  private startWallTime = 0;
  private elapsedSeconds = 0;

  constructor(analyzer: AudioAnalyzer) {
    this.analyzer = analyzer;
  }

  public getGroove(): JazzGrooveId {
    return this.groove;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentTime(): number {
    if (!this.playing) return this.elapsedSeconds;
    return this.elapsedSeconds + (performance.now() - this.startWallTime) / 1000;
  }

  public setCurrentTime(sec: number): void {
    this.elapsedSeconds = Math.max(0, sec);
    this.startWallTime = performance.now();
  }

  public setGroove(groove: JazzGrooveId): void {
    this.groove = groove;
    if (this.playing) {
      this.stopTimer();
      this.startTimer();
    }
  }

  public start(): void {
    const ctx = this.analyzer.ensureContext();
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.55;
    }
    if (!this.noiseBuffer) {
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }
    this.analyzer.attachNode(this.masterGain);
    this.playing = true;
    this.startWallTime = performance.now();
    this.startTimer();
  }

  public pause(): void {
    if (!this.playing) return;
    this.elapsedSeconds += (performance.now() - this.startWallTime) / 1000;
    this.playing = false;
    this.stopTimer();
    this.analyzer.setPlaying(false);
  }

  public stop(): void {
    this.pause();
    this.elapsedSeconds = 0;
    this.step = 0;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 0.4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private startTimer(): void {
    const g = GROOVE_DATA[this.groove];
    const quarterMs = (60 / g.bpm) * 1000;
    const scheduleNext = () => {
      if (!this.playing) return;
      this.triggerStep(this.step);
      const isOffbeat = this.step % 2 === 1;
      const delay = isOffbeat
        ? quarterMs * 0.5 * (1 - g.swing)
        : quarterMs * 0.5 * (1 + g.swing);
      this.step = (this.step + 1) % 32;
      this.timerId = window.setTimeout(scheduleNext, Math.max(80, delay));
    };
    scheduleNext();
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private triggerStep(step: number): void {
    const ctx = this.analyzer.getContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + 0.02;
    const g = GROOVE_DATA[this.groove];
    const beatIdx = Math.floor(step / 2) % 16;
    const chordIdx = Math.floor(beatIdx / 4);
    const isDown = step % 2 === 0;

    // Walking upright bass on quarter beats
    if (isDown || (this.groove === 'cosmic-fusion' && step % 4 === 3)) {
      const note = g.bass[beatIdx];
      this.playBass(ctx, now, midiToFreq(note), 60 / g.bpm * 0.85);
    }

    // Swung ride cymbal / brush hi-hat
    if (this.groove === 'blue-note-swing') {
      if (isDown || beatIdx % 2 === 1) {
        this.playRide(ctx, now, isDown ? 0.14 : 0.09);
      }
    } else if (this.groove === 'midnight-quartet') {
      if (isDown) this.playBrush(ctx, now, beatIdx % 4 === 0 ? 0.09 : 0.05);
    } else {
      this.playRide(ctx, now, isDown ? 0.11 : 0.06);
    }

    // Warm kick pulse
    if ((this.groove === 'cosmic-fusion' && (step % 8 === 0 || step % 8 === 5)) ||
        (this.groove !== 'cosmic-fusion' && step % 8 === 0)) {
      this.playKick(ctx, now, this.groove === 'midnight-quartet' ? 0.25 : 0.42);
    }

    // Rhodes piano comping chords
    const compHit = (this.groove === 'midnight-quartet' && (step === 0 || step === 8 || step === 16 || step === 24)) ||
                    (this.groove === 'blue-note-swing' && (step === 0 || step === 7 || step === 14 || step === 22)) ||
                    (this.groove === 'cosmic-fusion' && (step === 0 || step === 6 || step === 16 || step === 23));
    if (compHit) {
      const chord = g.chords[chordIdx];
      this.playRhodesChord(ctx, now, chord.map(midiToFreq), this.groove === 'midnight-quartet' ? 2.4 : 0.95);
    }

    // Melodic muted trumpet / sax lead
    if (isDown) {
      const leadMidi = g.lead[beatIdx];
      if (leadMidi !== null) {
        this.playLeadHorn(ctx, now, midiToFreq(leadMidi), this.groove === 'midnight-quartet' ? 0.9 : 0.42);
      }
    }
  }

  private playBass(ctx: AudioContext, t: number, freq: number, dur: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = this.groove === 'cosmic-fusion' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.groove === 'cosmic-fusion' ? 680 : 380, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.45, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter).connect(gain).connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playKick(ctx: AudioContext, t: number, vol: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain).connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playRide(ctx: AudioContext, t: number, vol: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(hp).connect(gain).connect(this.masterGain!);
    src.start(t);
    src.stop(t + 0.16);
  }

  private playBrush(ctx: AudioContext, t: number, vol: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    src.connect(bp).connect(gain).connect(this.masterGain!);
    src.start(t);
    src.stop(t + 0.36);
  }

  private playRhodesChord(ctx: AudioContext, t: number, freqs: number[], dur: number): void {
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }

  private playLeadHorn(ctx: AudioContext, t: number, freq: number, dur: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = this.groove === 'midnight-quartet' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.groove === 'midnight-quartet' ? 1100 : 1800, t);
    filter.frequency.exponentialRampToValueAtTime(650, t + dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter).connect(gain).connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  public dispose(): void {
    this.stop();
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch { /* noop */ }
      this.masterGain = null;
    }
  }
}
