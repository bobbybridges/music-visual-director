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
  private bassFluxAvg = 0.04;
  private midFluxAvg = 0.04;
  private trebleFluxAvg = 0.03;
  private prevRawSpec = new Float32Array(128);
  private bandFloor = { sub: 0.05, bass: 0.08, lowMid: 0.04, mid: 0.04, highMid: 0.02, treble: 0.01, energy: 0.05 };
  private bandPeak = { sub: 0.35, bass: 0.45, lowMid: 0.35, mid: 0.35, highMid: 0.25, treble: 0.15, energy: 0.35 };
  private beatPulse = 0;
  private beatPhase = 0;
  private lastBeatTime = 0;
  private bpm = 108;
  private beatIntervals: number[] = [];

  // Musical Audio Cue trackers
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
    let bassFlux = 0;
    let midFlux = 0;
    let trebleFlux = 0;
    let fluxNorm = 0;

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
        this.waveform[i] = Math.max(-1, Math.min(1, s * 1.6));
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
      let peakBin = 48;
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
        // Map dB [-86, -12] -> [0, 1]
        const norm = Math.max(0, Math.min(1, (acc + 86) / 74));
        const val = norm * norm;
        const diff = val - this.prevRawSpec[i];
        if (diff > 0) {
          flux += diff;
          if (i >= 2 && i <= 26) bassFlux += diff;
          else if (i >= 34 && i <= 78) midFlux += diff;
          else if (i >= 82 && i <= 124) trebleFlux += diff;
        }
        this.prevRawSpec[i] = val;
        this.prevSpec[i] = val;
        this.spectrum[i] = val;

        weightedFreq += val * (i / 127);
        totalMag += val;
        logSum += Math.log(val + 1e-4);
        // Track melodic bins (~250 Hz .. 4.8 kHz) so horns/sax drive pitch color & angle
        if (i >= 32 && i <= 106 && val > peakVal) {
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
          const norm = Math.max(0, Math.min(1, (this.freqData[b] + 86) / 74));
          s += norm * norm;
          c++;
        }
        return c > 0 ? s / c : 0;
      };

      const adaptBand = (key: keyof typeof this.bandFloor, raw: number): number => {
        const fl = this.bandFloor[key];
        const pk = this.bandPeak[key];
        // Floor creeps up gently to cut sustained rumble, drops immediately on silence
        this.bandFloor[key] = raw < fl ? raw : fl + (raw - fl) * Math.min(1, dt * 0.18);
        // Peak rises immediately and decays steadily so quiet & loud sections both span [0..1]
        this.bandPeak[key] = raw > pk ? raw : Math.max(this.bandFloor[key] + 0.08, pk - dt * 0.32 * Math.max(0.25, pk));
        const span = Math.max(0.08, this.bandPeak[key] - this.bandFloor[key]);
        return Math.max(0, Math.min(1, (raw - this.bandFloor[key]) / span));
      };

      const subN = adaptBand('sub', avgBand(20, 60));
      const bassN = adaptBand('bass', avgBand(60, 250));
      const lowMidN = adaptBand('lowMid', avgBand(250, 600));
      const midN = adaptBand('mid', avgBand(600, 2000));
      const highMidN = adaptBand('highMid', avgBand(2000, 6000));
      const trebleN = adaptBand('treble', avgBand(6000, 18000));

      // Adaptive auto-gain so quiet intros and loud shout choruses both swing dramatically
      this.autoGainMax = Math.max(0.10, this.autoGainMax * Math.pow(0.84, dt), rawEnergy * 1.06);
      const energyN = adaptBand('energy', Math.min(1, rawEnergy / this.autoGainMax));

      fluxNorm = Math.min(1, flux / 6.5);
      bassFlux = Math.min(1, bassFlux / 2.2);
      midFlux = Math.min(1, midFlux / 2.4);
      trebleFlux = Math.min(1, trebleFlux / 1.8);
      this.fluxAvg = this.fluxAvg * 0.90 + fluxNorm * 0.10;
      this.bassFluxAvg = this.bassFluxAvg * 0.90 + bassFlux * 0.10;
      this.midFluxAvg = this.midFluxAvg * 0.90 + midFlux * 0.10;
      this.trebleFluxAvg = this.trebleFluxAvg * 0.89 + trebleFlux * 0.11;

      const centroid = weightedFreq / totalMag;
      const geoMean = Math.exp(logSum / 128);
      const arithMean = totalMag / 128;
      const flatness = Math.max(0, Math.min(1, geoMean / (arithMean + 1e-4)));

      const smooth = (cur: number, target: number, attack: number, release: number) =>
        target > cur ? cur + (target - cur) * Math.min(1, dt * attack) : cur + (target - cur) * Math.min(1, dt * release);

      this.smoothed.sub = smooth(this.smoothed.sub, subN, 26, 7.5);
      this.smoothed.bass = smooth(this.smoothed.bass, bassN, 26, 7.5);
      this.smoothed.lowMid = smooth(this.smoothed.lowMid, lowMidN, 24, 8);
      this.smoothed.mid = smooth(this.smoothed.mid, midN, 24, 8);
      this.smoothed.highMid = smooth(this.smoothed.highMid, highMidN, 28, 9.5);
      this.smoothed.treble = smooth(this.smoothed.treble, trebleN, 30, 11);
      this.smoothed.energy = smooth(this.smoothed.energy, energyN, 20, 6.5);
      this.smoothed.centroid = smooth(this.smoothed.centroid, centroid, 12, 5);
      this.smoothed.flux = smooth(this.smoothed.flux, fluxNorm, 28, 10);
      this.smoothed.flatness = smooth(this.smoothed.flatness, flatness, 10, 5);
      this.smoothed.dominantPitch = smooth(this.smoothed.dominantPitch, (peakBin - 32) / 74, 14, 5.5);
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

    const r = Math.max(0.25, reactivity);
    // Contrast curve preserves full [0..1] swing without flat-topping at high reactivity
    const gamma = 1.35 / Math.max(0.4, Math.min(1.8, r));
    const shape = (v: number) => Math.max(0, Math.min(1, Math.pow(Math.max(0, Math.min(1, v)), gamma)));
    const sub = shape(this.smoothed.sub);
    const bass = shape(this.smoothed.bass);
    const lowMid = shape(this.smoothed.lowMid);
    const mid = shape(this.smoothed.mid);
    const highMid = shape(this.smoothed.highMid);
    const treble = shape(this.smoothed.treble);
    const energy = shape(this.smoothed.energy);

    // --- Derive independent musical audio cues from raw multi-band spectral flux ---
    let bassHit = false;
    let midHit = false;
    let trebleHit = false;
    let phraseHit = false;

    if (live) {
      if (bassFlux > this.bassFluxAvg * 1.42 + 0.045 && this.elapsed - this.lastBassHit > 0.14) {
        bassHit = true;
        this.lastBassHit = this.elapsed;
        this.bassPulse = 1.0;
      }
      if (midFlux > this.midFluxAvg * 1.38 + 0.045 && this.elapsed - this.lastMidHit > 0.12) {
        midHit = true;
        this.lastMidHit = this.elapsed;
        this.midPulse = 1.0;
      }
      if (trebleFlux > this.trebleFluxAvg * 1.40 + 0.035 && this.elapsed - this.lastTrebleHit > 0.10) {
        trebleHit = true;
        this.lastTrebleHit = this.elapsed;
        this.treblePulse = 1.0;
      }
      if ((fluxNorm > this.fluxAvg * 1.38 + 0.04 || (bassHit && midHit)) && this.elapsed - this.lastBeatTime > 0.19) {
        const interval = this.elapsed - this.lastBeatTime;
        if (interval > 0.24 && interval < 1.4) {
          this.beatIntervals.push(interval);
          if (this.beatIntervals.length > 8) this.beatIntervals.shift();
          const avgInt = this.beatIntervals.reduce((a, b) => a + b, 0) / this.beatIntervals.length;
          this.bpm = Math.round(Math.max(58, Math.min(210, 60 / avgInt)));
        }
        this.lastBeatTime = this.elapsed;
        this.beatPulse = 1.0;
        beatTriggered = true;
        this.beatCount++;
      } else {
        this.beatPulse = Math.max(0, this.beatPulse - dt * 4.8);
      }
      if ((this.beatCount > 0 && this.beatCount % 4 === 0 && beatTriggered) ||
          (bassHit && midHit && this.elapsed - this.lastPhraseHit > 1.8)) {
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
        if (this.beatCount % 4 === 0) {
          phraseHit = true;
          this.phrasePulse = 0.95;
          this.phraseCount++;
          this.orientationSign = this.orientationSign === 1 ? -1 : 1;
        }
      }
    }

    const activeBpm = live ? this.bpm : 82;
    this.musicalTime += dt * (activeBpm / 60);
    const bp = Math.max(0, Math.min(1, this.beatPulse));

    this.bassPulse = Math.max(0, this.bassPulse - dt * 4.6);
    this.midPulse = Math.max(0, this.midPulse - dt * 5.2);
    this.treblePulse = Math.max(0, this.treblePulse - dt * 6.2);
    this.phrasePulse = Math.max(0, this.phrasePulse - dt * 2.0);

    const targetAngle = Math.max(-1, Math.min(1, (this.smoothed.dominantPitch - 0.45) * 1.9 + (this.smoothed.centroid - 0.42) * 1.2));
    this.orientationAngle += (targetAngle - this.orientationAngle) * Math.min(1, dt * 4.2);

    const targetHue = Math.max(-65, Math.min(65, (this.smoothed.dominantPitch - 0.45) * 95 + (this.smoothed.centroid - 0.4) * 55));
    this.harmonicHue += (targetHue - this.harmonicHue) * Math.min(1, dt * 3.0);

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
