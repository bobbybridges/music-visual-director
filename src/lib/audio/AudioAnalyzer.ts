import type { AudioEnergyState, AudioFeatures, AudioFocus } from '../types';

export type AudioSourceMode = 'idle' | 'file' | 'mic' | 'demo';

export class AudioAnalyzer {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private attachedNode: AudioNode | null = null;
  private attachedEl: HTMLAudioElement | null = null;

  private freqData: Float32Array<ArrayBuffer> = new Float32Array(1024);
  private timeData: Float32Array<ArrayBuffer> = new Float32Array(2048);
  private prevSpec = new Float32Array(128);

  public readonly spectrum = new Float32Array(128);
  public readonly waveform = new Float32Array(256);

  private smoothed = {
    sub: 0,
    bass: 0,
    lowMid: 0,
    mid: 0,
    highMid: 0,
    treble: 0,
    energy: 0,
    centroid: 0.4,
    flux: 0,
    flatness: 0.2,
    dominantPitch: 0.3,
  };

  private autoGainMax = 0.25;
  private fluxAvg = 0.05;
  private beatPulse = 0;
  private beatPhase = 0;
  private lastBeatTime = 0;
  private bpm = 108;
  private beatIntervals: number[] = [];

  // Musical Audio Cue trackers
  private bassAvg = 0.15;
  private midAvg = 0.15;
  private trebleAvg = 0.1;
  private lastBassHit = -10;
  private lastMidHit = -10;
  private lastTrebleHit = -10;
  private lastPhraseHit = -10;
  private bassPulse = 0;
  private midPulse = 0;
  private treblePulse = 0;
  private phrasePulse = 0;
  private beatCount = 0;
  private phraseCount = 0;
  private musicalTime = 0;
  private orientationSign: 1 | -1 = 1;
  private orientationAngle = 0;
  private harmonicHue = 0;

  private inputGain = 1.0;
  private mode: AudioSourceMode = 'idle';
  private isPlaying = false;
  private offlineMode = false;
  private offlineSampleRate = 44100;
  private frame = 0;
  private elapsed = 0;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.72;
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.inputGain;
      this.gainNode.connect(this.analyser);
      this.freqData = new Float32Array(this.analyser.frequencyBinCount) as Float32Array<ArrayBuffer>;
      this.timeData = new Float32Array(this.analyser.fftSize) as Float32Array<ArrayBuffer>;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public getMode(): AudioSourceMode {
    return this.mode;
  }

  public setGain(value: number): void {
    this.inputGain = Math.max(0.1, Math.min(4.0, value));
    if (this.gainNode) {
      this.gainNode.gain.value = this.inputGain;
    }
  }

  public getGain(): number {
    return this.inputGain;
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setOfflineFrame(freqDb: Float32Array, timeSamples: Float32Array, sampleRate = 44100): void {
    const fn = Math.min(this.freqData.length, freqDb.length);
    for (let i = 0; i < fn; i++) this.freqData[i] = freqDb[i];
    const tn = Math.min(this.timeData.length, timeSamples.length);
    for (let i = 0; i < tn; i++) this.timeData[i] = timeSamples[i];
    this.offlineMode = true;
    this.offlineSampleRate = sampleRate;
    this.mode = 'file';
    this.isPlaying = true;
  }

  public clearOfflineFrame(): void {
    this.offlineMode = false;
  }

  public attachMediaElement(el: HTMLAudioElement): void {
    const ctx = this.ensureContext();
    this.disconnectMic();
    this.disconnectNode();
    if (this.attachedEl !== el) {
      if (this.mediaSource) {
        try { this.mediaSource.disconnect(); } catch { /* noop */ }
      }
      this.mediaSource = ctx.createMediaElementSource(el);
      this.attachedEl = el;
    }
    if (this.mediaSource && this.gainNode) {
      try { this.mediaSource.disconnect(); } catch { /* noop */ }
      this.mediaSource.connect(this.gainNode);
      this.mediaSource.connect(ctx.destination);
    }
    this.mode = 'file';
    this.isPlaying = !el.paused;
  }

  public attachNode(node: AudioNode): void {
    const ctx = this.ensureContext();
    this.disconnectMic();
    if (this.mediaSource) {
      try { this.mediaSource.disconnect(); } catch { /* noop */ }
    }
    this.disconnectNode();
    this.attachedNode = node;
    if (this.gainNode) {
      node.connect(this.gainNode);
      node.connect(ctx.destination);
    }
    this.mode = 'demo';
    this.isPlaying = true;
  }

  public async attachMicrophone(deviceId?: string): Promise<MediaDeviceInfo[]> {
    const ctx = this.ensureContext();
    this.disconnectMic();
    this.disconnectNode();
    if (this.mediaSource) {
      try { this.mediaSource.disconnect(); } catch { /* noop */ }
    }
    const constraints: MediaStreamConstraints = {
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      },
    };
    this.micStream = await navigator.mediaDevices.getUserMedia(constraints);
    this.micSource = ctx.createMediaStreamSource(this.micStream);
    // Intentionally NOT connected to ctx.destination to avoid stage feedback!
    if (this.gainNode) {
      this.micSource.connect(this.gainNode);
    }
    this.mode = 'mic';
    this.isPlaying = true;
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audioinput');
  }

  public async listAudioInputs(): Promise<MediaDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audioinput');
  }

  public disconnectMic(): void {
    if (this.micSource) {
      try { this.micSource.disconnect(); } catch { /* noop */ }
      this.micSource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) track.stop();
      this.micStream = null;
    }
    if (this.mode === 'mic') {
      this.mode = 'idle';
      this.isPlaying = false;
    }
  }

  private disconnectNode(): void {
    if (this.attachedNode) {
      try { this.attachedNode.disconnect(); } catch { /* noop */ }
      this.attachedNode = null;
    }
  }

  public sample(dt: number, focus: AudioFocus, reactivity = 1.0): AudioFeatures {
    this.frame++;
    this.elapsed += dt;

    const live = this.offlineMode || (this.analyser && this.ctx && this.ctx.state === 'running' && this.mode !== 'idle' && (this.mode === 'mic' || this.isPlaying));
    let rawEnergy = 0;
    let beatTriggered = false;

    if (live) {
      if (!this.offlineMode && this.analyser) {
        this.analyser.getFloatFrequencyData(this.freqData);
        this.analyser.getFloatTimeDomainData(this.timeData);
      }

      // Downsample waveform to 256 samples
      const stepW = this.timeData.length / 256;
      let sumSq = 0;
      for (let i = 0; i < 256; i++) {
        const s = this.timeData[Math.floor(i * stepW)] || 0;
        this.waveform[i] = Math.max(-1, Math.min(1, s * 1.4));
        sumSq += s * s;
      }
      rawEnergy = Math.sqrt(sumSq / 256);

      // Map FFT bins to 128 log-spaced spectrum bins (25 Hz .. 16 kHz)
      const sr = this.offlineMode ? this.offlineSampleRate : (this.ctx?.sampleRate ?? 44100);
      const binCount = this.freqData.length;
      const nyquist = sr / 2;
      const minF = 25;
      const maxF = Math.min(16500, nyquist);
      const logMin = Math.log(minF);
      const logMax = Math.log(maxF);

      let weightedFreq = 0;
      let totalMag = 0.0001;
      let logSum = 0;
      let flux = 0;
      let peakBin = 0;
      let peakVal = 0;

      for (let i = 0; i < 128; i++) {
        const f0 = Math.exp(logMin + ((i / 128) * (logMax - logMin)));
        const f1 = Math.exp(logMin + (((i + 1) / 128) * (logMax - logMin)));
        const b0 = Math.max(0, Math.min(binCount - 1, Math.floor((f0 / nyquist) * binCount)));
        const b1 = Math.max(b0, Math.min(binCount - 1, Math.ceil((f1 / nyquist) * binCount)));
        let acc = -100;
        for (let b = b0; b <= b1; b++) {
          if (this.freqData[b] > acc) acc = this.freqData[b];
        }
        // Map dB [-90, -14] -> [0, 1]
        const norm = Math.max(0, Math.min(1, (acc + 90) / 76));
        const val = norm * norm;
        const diff = val - this.prevSpec[i];
        if (diff > 0) flux += diff;
        this.prevSpec[i] = val;
        this.spectrum[i] = val;

        weightedFreq += val * (i / 127);
        totalMag += val;
        logSum += Math.log(val + 1e-4);
        if (val > peakVal) {
          peakVal = val;
          peakBin = i;
        }
      }

      const avgBand = (fLo: number, fHi: number): number => {
        const b0 = Math.max(0, Math.min(binCount - 1, Math.floor((fLo / nyquist) * binCount)));
        const b1 = Math.max(b0, Math.min(binCount - 1, Math.ceil((fHi / nyquist) * binCount)));
        let s = 0;
        let c = 0;
        for (let b = b0; b <= b1; b++) {
          const norm = Math.max(0, Math.min(1, (this.freqData[b] + 90) / 74));
          s += norm * norm;
          c++;
        }
        return c > 0 ? s / c : 0;
      };

      const sub = avgBand(20, 60);
      const bass = avgBand(60, 250);
      const lowMid = avgBand(250, 600);
      const mid = avgBand(600, 2000);
      const highMid = avgBand(2000, 6000);
      const treble = avgBand(6000, 18000);

      // Adaptive auto-gain so quiet jazz ballads and loud big-band climaxes both look rich
      this.autoGainMax = Math.max(0.12, this.autoGainMax * Math.pow(0.92, dt), rawEnergy * 1.12);
      const normEnergy = Math.min(1, rawEnergy / this.autoGainMax);

      const fluxNorm = Math.min(1, flux / 9.0);
      this.fluxAvg = this.fluxAvg * 0.94 + fluxNorm * 0.06;

      // Transient onset / beat detection
      if (fluxNorm > this.fluxAvg * 1.65 + 0.085 && this.elapsed - this.lastBeatTime > 0.24) {
        const interval = this.elapsed - this.lastBeatTime;
        if (interval > 0.28 && interval < 1.5) {
          this.beatIntervals.push(interval);
          if (this.beatIntervals.length > 8) this.beatIntervals.shift();
          const avgInt = this.beatIntervals.reduce((a, b) => a + b, 0) / this.beatIntervals.length;
          this.bpm = Math.round(Math.max(52, Math.min(210, 60 / avgInt)));
        }
        this.lastBeatTime = this.elapsed;
        this.beatPulse = 1.0;
        beatTriggered = true;
      } else {
        this.beatPulse = Math.max(0, this.beatPulse - dt * 3.4);
      }

      const centroid = weightedFreq / totalMag;
      const geoMean = Math.exp(logSum / 128);
      const arithMean = totalMag / 128;
      const flatness = Math.max(0, Math.min(1, geoMean / (arithMean + 1e-4)));

      const smooth = (cur: number, target: number, attack: number, release: number) =>
        target > cur ? cur + (target - cur) * Math.min(1, dt * attack) : cur + (target - cur) * Math.min(1, dt * release);

      this.smoothed.sub = smooth(this.smoothed.sub, Math.min(1, sub * 1.25), 18, 6);
      this.smoothed.bass = smooth(this.smoothed.bass, Math.min(1, bass * 1.2), 18, 6);
      this.smoothed.lowMid = smooth(this.smoothed.lowMid, Math.min(1, lowMid * 1.3), 16, 7);
      this.smoothed.mid = smooth(this.smoothed.mid, Math.min(1, mid * 1.35), 16, 7);
      this.smoothed.highMid = smooth(this.smoothed.highMid, Math.min(1, highMid * 1.6), 20, 8);
      this.smoothed.treble = smooth(this.smoothed.treble, Math.min(1, treble * 2.0), 22, 9);
      this.smoothed.energy = smooth(this.smoothed.energy, normEnergy, 14, 5);
      this.smoothed.centroid = smooth(this.smoothed.centroid, centroid, 10, 4);
      this.smoothed.flux = smooth(this.smoothed.flux, fluxNorm, 24, 9);
      this.smoothed.flatness = smooth(this.smoothed.flatness, flatness, 8, 4);
      this.smoothed.dominantPitch = smooth(this.smoothed.dominantPitch, peakBin / 127, 10, 4);
      this.beatPhase = (this.beatPhase + dt * (this.bpm / 60)) % 1;
    } else {
      // Gentle musical breathing idle motion so all 110 previews come alive immediately
      const t = this.elapsed;
      const swing = 0.5 + 0.5 * Math.sin(t * 2.2);
      const breath = 0.5 + 0.5 * Math.sin(t * 0.7);
      this.smoothed.sub = 0.18 + 0.14 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1), 2);
      this.smoothed.bass = 0.24 + 0.18 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + 0.2), 2);
      this.smoothed.lowMid = 0.2 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.3 + 0.8));
      this.smoothed.mid = 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.7 + 1.4));
      this.smoothed.highMid = 0.14 + 0.12 * (0.5 + 0.5 * Math.sin(t * 2.9 + 2.1));
      this.smoothed.treble = 0.12 + 0.1 * (0.5 + 0.5 * Math.sin(t * 3.7 + 0.5));
      this.smoothed.energy = 0.28 + 0.14 * breath;
      this.smoothed.centroid = 0.38 + 0.12 * Math.sin(t * 0.43);
      this.smoothed.flux = 0.1 + 0.12 * Math.pow(swing, 4);
      this.smoothed.flatness = 0.18 + 0.08 * Math.sin(t * 0.6);
      this.smoothed.dominantPitch = 0.35 + 0.2 * Math.sin(t * 0.55);
      rawEnergy = this.smoothed.energy * 0.25;

      const phasePrev = this.beatPhase;
      this.beatPhase = (this.beatPhase + dt * (82 / 60)) % 1;
      if (this.beatPhase < phasePrev) {
        this.beatPulse = 0.65;
        beatTriggered = true;
      } else {
        this.beatPulse = Math.max(0, this.beatPulse - dt * 2.8);
      }

      for (let i = 0; i < 256; i++) {
        const u = i / 256;
        this.waveform[i] =
          (Math.sin(u * Math.PI * 4 + t * 3.2) * 0.35 +
            Math.sin(u * Math.PI * 10 - t * 2.1) * 0.18 +
            Math.sin(u * Math.PI * 18 + t * 5.4) * 0.08) *
          (0.6 + 0.4 * breath);
      }
      for (let i = 0; i < 128; i++) {
        const u = i / 127;
        const env = Math.exp(-u * 2.4);
        const ripple = 0.5 + 0.5 * Math.sin(u * 14 - t * 2.6 + Math.sin(t + u * 6));
        this.spectrum[i] = env * (0.28 + 0.42 * ripple) * (0.7 + 0.3 * swing);
      }
    }

    const r = Math.max(0, reactivity);
    const scale = (v: number) => Math.max(0, Math.min(1, v * r));
    const sub = scale(this.smoothed.sub);
    const bass = scale(this.smoothed.bass);
    const lowMid = scale(this.smoothed.lowMid);
    const mid = scale(this.smoothed.mid);
    const highMid = scale(this.smoothed.highMid);
    const treble = scale(this.smoothed.treble);
    const energy = scale(this.smoothed.energy);
    const bp = Math.max(0, Math.min(1, this.beatPulse * Math.min(1.2, r)));

    // --- Derive independent musical audio cues (colors, orientations, spawns, timings) ---
    const activeBpm = live ? this.bpm : 82;
    this.musicalTime += dt * (activeBpm / 60);

    let bassHit = false;
    let midHit = false;
    let trebleHit = false;
    let phraseHit = false;

    if (live) {
      this.bassAvg = this.bassAvg * 0.94 + bass * 0.06;
      this.midAvg = this.midAvg * 0.93 + mid * 0.07;
      this.trebleAvg = this.trebleAvg * 0.92 + treble * 0.08;

      if (bass > this.bassAvg * 1.48 + 0.12 && this.elapsed - this.lastBassHit > 0.24) {
        bassHit = true;
        this.lastBassHit = this.elapsed;
        this.bassPulse = 1.0;
      }
      if (mid > this.midAvg * 1.45 + 0.11 && this.elapsed - this.lastMidHit > 0.2) {
        midHit = true;
        this.lastMidHit = this.elapsed;
        this.midPulse = 1.0;
      }
      if (treble > this.trebleAvg * 1.5 + 0.09 && this.elapsed - this.lastTrebleHit > 0.16) {
        trebleHit = true;
        this.lastTrebleHit = this.elapsed;
        this.treblePulse = 1.0;
      }
      if (beatTriggered) {
        this.beatCount++;
      }
      if ((this.beatCount > 0 && this.beatCount % 8 === 0 && beatTriggered) ||
          (this.smoothed.flux > 0.65 && this.elapsed - this.lastPhraseHit > 3.2)) {
        phraseHit = true;
        this.lastPhraseHit = this.elapsed;
        this.phrasePulse = 1.0;
        this.phraseCount++;
        this.orientationSign = this.orientationSign === 1 ? -1 : 1;
      }
    } else {
      // Gentle musical idle cues so beat-synced worlds visibly breathe before pressing Play
      if (beatTriggered) {
        this.beatCount++;
        if (this.beatCount % 2 === 1) {
          bassHit = true;
          this.bassPulse = 0.85;
        }
        if (this.beatCount % 2 === 0) {
          midHit = true;
          this.midPulse = 0.8;
        }
        if (this.beatCount % 3 === 0) {
          trebleHit = true;
          this.treblePulse = 0.72;
        }
        if (this.beatCount % 8 === 0) {
          phraseHit = true;
          this.phrasePulse = 0.95;
          this.phraseCount++;
          this.orientationSign = this.orientationSign === 1 ? -1 : 1;
        }
      }
    }

    this.bassPulse = Math.max(0, this.bassPulse - dt * 3.1);
    this.midPulse = Math.max(0, this.midPulse - dt * 3.6);
    this.treblePulse = Math.max(0, this.treblePulse - dt * 4.5);
    this.phrasePulse = Math.max(0, this.phrasePulse - dt * 1.15);

    const targetAngle = Math.max(-1, Math.min(1, (this.smoothed.dominantPitch - 0.35) * 1.6 + (this.smoothed.centroid - 0.42) * 1.1));
    this.orientationAngle += (targetAngle - this.orientationAngle) * Math.min(1, dt * 3.2);

    const targetHue = Math.max(-60, Math.min(60, (this.smoothed.dominantPitch - 0.35) * 75 + (this.smoothed.centroid - 0.4) * 45));
    this.harmonicHue += (targetHue - this.harmonicHue) * Math.min(1, dt * 2.2);

    const energyState: AudioEnergyState =
      energy < 0.25 ? 'quiet' :
      energy < 0.55 ? 'groove' :
      energy < 0.78 ? 'swell' : 'climax';

    const barBeat = this.beatCount % 4;
    const barPhase = (barBeat + this.beatPhase) / 4;

    let focusedEnergy = energy;
    switch (focus) {
      case 'bass': focusedEnergy = Math.max(sub, bass); break;
      case 'lowMid': focusedEnergy = lowMid; break;
      case 'mid': focusedEnergy = mid; break;
      case 'highMid': focusedEnergy = highMid; break;
      case 'treble': focusedEnergy = treble; break;
      case 'beat': focusedEnergy = bp; break;
      default: focusedEnergy = energy;
    }

    return {
      sub,
      bass,
      lowMid,
      mid,
      highMid,
      treble,
      energy,
      rawEnergy,
      spectralCentroid: this.smoothed.centroid,
      spectralFlux: Math.min(1, this.smoothed.flux * r),
      spectralFlatness: this.smoothed.flatness,
      beatPulse: bp,
      beatPhase: this.beatPhase,
      bpm: activeBpm,
      dominantPitch: this.smoothed.dominantPitch,
      focusedEnergy,
      waveform: this.waveform,
      spectrum: this.spectrum,
      cues: {
        bassHit,
        midHit,
        trebleHit,
        phraseHit,
        bassPulse: this.bassPulse,
        midPulse: this.midPulse,
        treblePulse: this.treblePulse,
        phrasePulse: this.phrasePulse,
        beatCount: this.beatCount,
        barBeat,
        barPhase,
        phraseCount: this.phraseCount,
        musicalTime: this.musicalTime,
        orientationSign: this.orientationSign,
        orientationAngle: this.orientationAngle,
        harmonicHue: this.harmonicHue,
        energyState,
      },
      time: this.elapsed,
      dt,
      frame: this.frame,
      isIdle: !live,
    };
  }

  public dispose(): void {
    this.disconnectMic();
    this.disconnectNode();
    if (this.mediaSource) {
      try { this.mediaSource.disconnect(); } catch { /* noop */ }
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
