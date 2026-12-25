import type { AudioFocus, OfflineAnalysisSection, OfflineSongAnalysis } from '../types';

export async function analyzeAudioFile(file: File): Promise<OfflineSongAnalysis> {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  try {
    const buf = await file.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(buf);
    const sr = audioBuf.sampleRate;
    const duration = audioBuf.duration;
    const ch0 = audioBuf.getChannelData(0);
    const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : null;

    // Mix to mono
    const totalSamples = ch0.length;
    const secCount = Math.max(1, Math.floor(duration));
    const timeline: OfflineSongAnalysis['timeline'] = [];
    let maxRms = 0.001;
    let peakTime = 0;
    let prevRms = 0;

    for (let s = 0; s < secCount; s++) {
      const start = Math.floor(s * sr);
      const end = Math.min(totalSamples, Math.floor((s + 1) * sr));
      const len = Math.max(1, end - start);

      // Compute RMS and simple 3-band approximation via moving-average filter banks
      let sumSq = 0;
      let lowSq = 0;
      let highSq = 0;
      let zcr = 0;
      let lp = 0;
      let prevSample = 0;
      const alphaLow = Math.min(0.99, (2 * Math.PI * 250) / sr);

      for (let i = start; i < end; i++) {
        const x = ch1 ? 0.5 * (ch0[i] + ch1[i]) : ch0[i];
        sumSq += x * x;
        lp += alphaLow * (x - lp);
        const hp = x - lp;
        lowSq += lp * lp;
        highSq += hp * hp;
        if ((x >= 0 && prevSample < 0) || (x < 0 && prevSample >= 0)) zcr++;
        prevSample = x;
      }

      const rms = Math.sqrt(sumSq / len);
      const bassRaw = Math.sqrt(lowSq / len);
      const hiRaw = Math.sqrt(highSq / len);
      const brightness = Math.max(0, Math.min(1, (zcr / len) * 6.0));
      const flux = Math.max(0, rms - prevRms);
      prevRms = rms;
      if (rms > maxRms) {
        maxRms = rms;
        peakTime = s;
      }
      const midRaw = Math.max(0, rms - bassRaw * 0.5 - hiRaw * 0.3);
      timeline.push({
        t: s,
        rms,
        bass: bassRaw,
        mid: midRaw,
        treble: hiRaw * 0.85,
        brightness,
        flux,
      });
    }

    // Normalize timeline
    for (const pt of timeline) {
      pt.rms = Math.round((pt.rms / maxRms) * 1000) / 1000;
      pt.bass = Math.round(Math.min(1, (pt.bass / maxRms) * 1.1) * 1000) / 1000;
      pt.mid = Math.round(Math.min(1, (pt.mid / maxRms) * 1.2) * 1000) / 1000;
      pt.treble = Math.round(Math.min(1, (pt.treble / maxRms) * 1.35) * 1000) / 1000;
      pt.brightness = Math.round(pt.brightness * 1000) / 1000;
      pt.flux = Math.round(Math.min(1, (pt.flux / maxRms) * 4.0) * 1000) / 1000;
    }

    // Rough BPM estimation via RMS envelope autocorrelation (10 Hz)
    const hop = Math.max(1, Math.floor(sr / 10));
    const envLen = Math.floor(totalSamples / hop);
    const env = new Float32Array(envLen);
    for (let i = 0; i < envLen; i++) {
      let e = 0;
      const a = i * hop;
      const b = Math.min(totalSamples, a + hop);
      for (let j = a; j < b; j += 8) e += Math.abs(ch0[j]);
      env[i] = e;
    }
    let bestLag = 5; // 120 BPM @ 10Hz
    let bestCorr = -1;
    for (let lag = 3; lag <= 10; lag++) {
      let corr = 0;
      for (let i = lag; i < envLen; i++) corr += Math.max(0, env[i] - env[i - 1]) * Math.max(0, env[i - lag] - env[i - lag - 1]);
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    const estimatedBpm = Math.round((60 * 10) / bestLag);

    // Structural section segmentation (target 5-10 cues)
    const targetSections = Math.max(3, Math.min(10, Math.round(duration / 28)));
    const boundaries = [0];
    const minGap = Math.max(10, Math.floor(secCount / (targetSections + 3)));

    const novelty = timeline.map((pt, i) => {
      if (i < 4 || i > secCount - 5) return 0;
      const left = timeline.slice(i - 4, i).reduce((s, p) => s + p.rms + p.brightness * 0.5, 0) / 4;
      const right = timeline.slice(i, i + 4).reduce((s, p) => s + p.rms + p.brightness * 0.5, 0) / 4;
      return Math.abs(right - left) + pt.flux * 0.35;
    });

    const sortedIdx = novelty.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    for (const cand of sortedIdx) {
      if (boundaries.length >= targetSections) break;
      if (boundaries.every((b) => Math.abs(b - cand.i) >= minGap)) {
        boundaries.push(cand.i);
      }
    }
    boundaries.sort((a, b) => a - b);
    boundaries.push(secCount);

    const sections: OfflineAnalysisSection[] = [];
    for (let i = 0; i < boundaries.length - 1; i++) {
      const startTime = boundaries[i];
      const endTime = boundaries[i + 1];
      const slice = timeline.slice(startTime, endTime);
      const n = Math.max(1, slice.length);
      const avgEnergy = slice.reduce((s, p) => s + p.rms, 0) / n;
      const brightness = slice.reduce((s, p) => s + p.brightness, 0) / n;
      const bassAvg = slice.reduce((s, p) => s + p.bass, 0) / n;
      const midAvg = slice.reduce((s, p) => s + p.mid, 0) / n;
      const trebleAvg = slice.reduce((s, p) => s + p.treble, 0) / n;
      const total = Math.max(0.001, bassAvg + midAvg + trebleAvg);
      const onsetDensity = slice.reduce((s, p) => s + p.flux, 0) / n;

      const energyLabel: OfflineAnalysisSection['energyLabel'] =
        avgEnergy < 0.22 ? 'quiet' :
        avgEnergy < 0.42 ? 'low' :
        avgEnergy < 0.62 ? 'medium' :
        avgEnergy < 0.80 ? 'high' : 'peak';

      let suggestedFocus: AudioFocus = 'full';
      if (bassAvg / total > 0.48) suggestedFocus = 'bass';
      else if (trebleAvg / total > 0.36) suggestedFocus = 'treble';
      else if (midAvg / total > 0.42) suggestedFocus = 'mid';
      else if (onsetDensity > 0.38) suggestedFocus = 'beat';

      sections.push({
        index: i,
        startTime,
        endTime,
        duration: endTime - startTime,
        avgEnergy: Math.round(avgEnergy * 1000) / 1000,
        energyLabel,
        brightness: Math.round(brightness * 1000) / 1000,
        bassRatio: Math.round((bassAvg / total) * 1000) / 1000,
        midRatio: Math.round((midAvg / total) * 1000) / 1000,
        trebleRatio: Math.round((trebleAvg / total) * 1000) / 1000,
        onsetDensity: Math.round(onsetDensity * 1000) / 1000,
        suggestedFocus,
      });
    }

    const overallEnergy = timeline.reduce((s, p) => s + p.rms, 0) / timeline.length;
    return {
      fileName: file.name,
      duration: Math.round(duration * 100) / 100,
      sampleRate: sr,
      estimatedBpm,
      overallEnergy: Math.round(overallEnergy * 1000) / 1000,
      peakTime,
      sections,
      timeline,
    };
  } finally {
    void ctx.close();
  }
}
