import type {
  CueTransition,
  DecoFrameStyle,
  DecoMotifStyle,
  EasingType,
  Keyframe,
  KeyframeKind,
  NumericSceneParams,
  SceneParams,
  ShowCue,
  ShowTrack,
  AudioFocus,
  SurfaceFinish,
} from '../types';

export type DirectorMode = 'synced' | 'live-cue';

export function applyEasing(t: number, easing: EasingType = 'linear'): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'easeInQuad': return x * x;
    case 'easeOutQuad': return 1 - (1 - x) * (1 - x);
    case 'easeInOutCubic': return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'sinePulse': return Math.sin(x * Math.PI);
    default: return x;
  }
}

export interface DirectorListeners {
  onCueChange?: (cue: ShowCue, index: number, transition?: CueTransition) => void;
  onTrackLoad?: (track: ShowTrack | null) => void;
  onTimeUpdate?: (time: number, cueIndex: number) => void;
  onKeyframesChange?: (keyframes: Keyframe[]) => void;
  onRecordStateChange?: (recording: boolean) => void;
}

export interface DirectorUpdateResult {
  cue: ShowCue | null;
  paramPatch: Partial<SceneParams> | null;
  triggeredClicks: Array<{ x: number; y: number }>;
  triggeredScene: { sceneId: string; transition?: CueTransition } | null;
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const NUMERIC_SCENE_KEYS = new Set<string>([
  'intensity', 'speed', 'complexity', 'scale', 'symmetry',
  'reactivity', 'bloom', 'trail', 'rotation', 'hueShift',
  'decoAccent', 'decoLineWeight',
]);

export class TimelineDirector {
  private track: ShowTrack | null = null;
  private mode: DirectorMode = 'synced';
  private activeCueIndex = -1;
  private liveCueElapsed = 0;
  private currentTime = 0;
  private lastEvalTime = -1;
  private recording = false;
  private liveOverrides = new Map<string, unknown>();
  private listeners: DirectorListeners = {};

  public setListeners(listeners: DirectorListeners): void {
    this.listeners = listeners;
  }

  public getTrack(): ShowTrack | null {
    return this.track;
  }

  public getMode(): DirectorMode {
    return this.mode;
  }

  public setMode(mode: DirectorMode): void {
    this.mode = mode;
    if (mode === 'live-cue' && this.track && this.track.cues.length > 0 && this.activeCueIndex < 0) {
      this.triggerCue(0);
    }
  }

  public isRecording(): boolean {
    return this.recording;
  }

  public setRecording(on: boolean): void {
    if (this.recording === on) return;
    this.recording = on;
    if (!on) {
      this.liveOverrides.clear();
    }
    this.listeners.onRecordStateChange?.(this.recording);
  }

  public getActiveCueIndex(): number {
    return this.activeCueIndex;
  }

  public getActiveCue(): ShowCue | null {
    if (!this.track || this.activeCueIndex < 0 || this.activeCueIndex >= this.track.cues.length) return null;
    return this.track.cues[this.activeCueIndex];
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getKeyframes(): Keyframe[] {
    return this.track?.keyframes ? this.track.keyframes.slice() : [];
  }

  private ensureTrack(): ShowTrack {
    if (!this.track) {
      this.track = {
        version: '1.0',
        meta: {
          title: 'Custom Live Set',
          duration: 180,
          bpm: 116,
          moodArc: 'Live recorded director track',
        },
        cues: [],
        keyframes: [],
      };
      this.listeners.onTrackLoad?.(this.track);
    }
    if (!Array.isArray(this.track.keyframes)) {
      this.track.keyframes = [];
    }
    return this.track;
  }

  private sortAndNotifyKeyframes(): void {
    if (!this.track?.keyframes) return;
    this.track.keyframes.sort((a, b) => a.time - b.time);
    this.listeners.onKeyframesChange?.(this.track.keyframes.slice());
  }

  public loadTrack(track: ShowTrack | null): void {
    this.liveOverrides.clear();
    this.lastEvalTime = -1;
    if (track) {
      const sorted: ShowTrack = {
        ...track,
        cues: [...track.cues].sort((a, b) => a.startTime - b.startTime),
        keyframes: Array.isArray(track.keyframes)
          ? [...track.keyframes].sort((a, b) => a.time - b.time)
          : [],
      };
      this.track = sorted;
      this.activeCueIndex = -1;
      this.currentTime = 0;
      this.liveCueElapsed = 0;
      this.listeners.onTrackLoad?.(sorted);
      this.listeners.onKeyframesChange?.(sorted.keyframes!.slice());
      if (sorted.cues.length > 0) {
        this.triggerCue(0, { type: 'crossfade', duration: 0.6 });
      }
    } else {
      this.track = null;
      this.activeCueIndex = -1;
      this.listeners.onTrackLoad?.(null);
      this.listeners.onKeyframesChange?.([]);
    }
  }

  public recordKeyframe(kf: Omit<Keyframe, 'id'>): Keyframe {
    const track = this.ensureTrack();
    const kfs = track.keyframes!;
    const t = Math.max(0, Math.round(kf.time * 100) / 100);

    if (this.recording) {
      this.liveOverrides.set(kf.target, kf.value);
    }

    if (t > track.meta.duration) {
      track.meta.duration = Math.ceil(t + 4);
      this.listeners.onTrackLoad?.(track);
    }

    // Smart slider coalescing: keep curves clean by merging rapid drag updates within 0.12s
    if (kf.kind === 'param') {
      for (let i = kfs.length - 1; i >= 0; i--) {
        const existing = kfs[i];
        if (existing.kind === 'param' && existing.target === kf.target && Math.abs(existing.time - t) <= 0.12) {
          existing.time = t;
          existing.value = kf.value;
          if (kf.easing) existing.easing = kf.easing;
          if (kf.label) existing.label = kf.label;
          this.sortAndNotifyKeyframes();
          return existing;
        }
      }
    }

    const created: Keyframe = {
      id: genId('kf'),
      ...kf,
      time: t,
    };
    kfs.push(created);
    this.sortAndNotifyKeyframes();
    return created;
  }

  public addKeyframe(kf: Omit<Keyframe, 'id'>): Keyframe {
    const track = this.ensureTrack();
    const t = Math.max(0, Math.round(kf.time * 100) / 100);
    if (t > track.meta.duration) {
      track.meta.duration = Math.ceil(t + 4);
      this.listeners.onTrackLoad?.(track);
    }
    const created: Keyframe = {
      id: genId('kf'),
      ...kf,
      time: t,
    };
    track.keyframes!.push(created);
    this.sortAndNotifyKeyframes();
    return created;
  }

  public updateKeyframe(id: string, patch: Partial<Omit<Keyframe, 'id'>>): Keyframe | null {
    const kfs = this.track?.keyframes;
    if (!kfs) return null;
    const kf = kfs.find((k) => k.id === id);
    if (!kf) return null;
    if (patch.time !== undefined) {
      kf.time = Math.max(0, Math.round(patch.time * 100) / 100);
      if (this.track && kf.time > this.track.meta.duration) {
        this.track.meta.duration = Math.ceil(kf.time + 2);
        this.listeners.onTrackLoad?.(this.track);
      }
    }
    if (patch.kind !== undefined) kf.kind = patch.kind;
    if (patch.target !== undefined) kf.target = patch.target;
    if (patch.value !== undefined) kf.value = patch.value;
    if (patch.easing !== undefined) kf.easing = patch.easing;
    if (patch.label !== undefined) kf.label = patch.label;
    this.sortAndNotifyKeyframes();
    return kf;
  }

  public deleteKeyframe(id: string): boolean {
    const kfs = this.track?.keyframes;
    if (!kfs) return false;
    const idx = kfs.findIndex((k) => k.id === id);
    if (idx < 0) return false;
    kfs.splice(idx, 1);
    this.sortAndNotifyKeyframes();
    return true;
  }

  public duplicateKeyframe(id: string, offsetSec = 2): Keyframe | null {
    const kfs = this.track?.keyframes;
    if (!kfs) return null;
    const src = kfs.find((k) => k.id === id);
    if (!src) return null;
    const copyVal = Array.isArray(src.value)
      ? ([...src.value] as [string, string, string, string])
      : typeof src.value === 'object' && src.value !== null
        ? { ...src.value }
        : src.value;
    return this.addKeyframe({
      time: src.time + offsetSec,
      kind: src.kind,
      target: src.target,
      value: copyVal,
      easing: src.easing,
      label: src.label,
    });
  }

  public clearKeyframes(kind?: KeyframeKind): void {
    if (!this.track?.keyframes) return;
    if (kind) {
      this.track.keyframes = this.track.keyframes.filter((k) => k.kind !== kind);
    } else {
      this.track.keyframes = [];
    }
    this.sortAndNotifyKeyframes();
  }

  public quantizeKeyframes(bpm: number, subdivision = 1): number {
    const kfs = this.track?.keyframes;
    if (!kfs || kfs.length === 0) return 0;
    const safeBpm = Math.max(40, Math.min(240, bpm || 116));
    const step = 60 / safeBpm / Math.max(0.25, subdivision);
    for (const kf of kfs) {
      kf.time = Math.max(0, Math.round(Math.round(kf.time / step) * step * 100) / 100);
    }
    this.sortAndNotifyKeyframes();
    return kfs.length;
  }

  public triggerCue(index: number, transitionOverride?: CueTransition): ShowCue | null {
    if (!this.track || index < 0 || index >= this.track.cues.length) return null;
    this.activeCueIndex = index;
    this.liveCueElapsed = 0;
    const cue = this.track.cues[index];
    this.currentTime = cue.startTime;
    this.lastEvalTime = cue.startTime;
    this.listeners.onCueChange?.(cue, index, transitionOverride ?? cue.transition);
    this.listeners.onTimeUpdate?.(this.currentTime, index);
    return cue;
  }

  public nextCue(): ShowCue | null {
    if (!this.track || this.track.cues.length === 0) return null;
    const next = (this.activeCueIndex + 1) % this.track.cues.length;
    return this.triggerCue(next);
  }

  public prevCue(): ShowCue | null {
    if (!this.track || this.track.cues.length === 0) return null;
    const prev = (this.activeCueIndex - 1 + this.track.cues.length) % this.track.cues.length;
    return this.triggerCue(prev);
  }

  public updateCue(index: number, patch: Partial<ShowCue>): ShowCue | null {
    if (!this.track || index < 0 || index >= this.track.cues.length) return null;
    const cue = { ...this.track.cues[index], ...patch };
    this.track.cues[index] = cue;
    this.track.cues.sort((a, b) => a.startTime - b.startTime);
    const maxEnd = this.track.cues.reduce((m, c) => Math.max(m, c.endTime), this.track.meta.duration);
    this.track.meta.duration = maxEnd;
    this.listeners.onTrackLoad?.(this.track);
    return cue;
  }

  public deleteCue(index: number): boolean {
    if (!this.track || index < 0 || index >= this.track.cues.length) return false;
    this.track.cues.splice(index, 1);
    if (this.activeCueIndex >= this.track.cues.length) {
      this.activeCueIndex = this.track.cues.length - 1;
    }
    this.listeners.onTrackLoad?.(this.track);
    return true;
  }

  /**
   * Pure scrubber evaluation for seeking while paused or dragging playhead.
   * Does not trigger duplicate stage click bursts.
   */
  public evaluateAt(timeSec: number): { cue: ShowCue | null; paramPatch: Partial<SceneParams> | null; cueChanged: boolean } {
    if (!this.track) {
      this.currentTime = Math.max(0, timeSec);
      return { cue: null, paramPatch: null, cueChanged: false };
    }
    const duration = Math.max(1, this.track.meta.duration || (this.track.cues.length > 0 ? this.track.cues[this.track.cues.length - 1].endTime : 180));
    const t = Math.max(0, Math.min(duration, timeSec));
    this.currentTime = t;
    this.lastEvalTime = t;

    let cue: ShowCue | null = null;
    let cueChanged = false;
    if (this.track.cues.length > 0) {
      let idx = this.track.cues.findIndex((c) => t >= c.startTime && t < c.endTime);
      if (idx < 0) idx = this.track.cues.length - 1;
      cueChanged = idx !== this.activeCueIndex;
      this.activeCueIndex = idx;
      cue = this.track.cues[idx];
    }

    const patch: Partial<SceneParams> = cue
      ? this.computeParamsForCue(cue, Math.max(0, Math.min(1, (t - cue.startTime) / Math.max(0.1, cue.endTime - cue.startTime))))
      : {};

    this.applyKeyframesToPatch(t, patch, false, cue ? cue.startTime : 0);
    this.listeners.onTimeUpdate?.(t, this.activeCueIndex);
    return { cue, paramPatch: Object.keys(patch).length > 0 ? patch : null, cueChanged };
  }

  public update(timeSec: number, dt: number): DirectorUpdateResult {
    const empty: DirectorUpdateResult = { cue: null, paramPatch: null, triggeredClicks: [], triggeredScene: null };
    if (!this.track || (this.track.cues.length === 0 && (!this.track.keyframes || this.track.keyframes.length === 0))) {
      return empty;
    }

    if (this.mode === 'live-cue') {
      if (this.track.cues.length === 0) return empty;
      if (this.activeCueIndex < 0) this.triggerCue(0);
      this.liveCueElapsed += dt;
      const cue = this.track.cues[this.activeCueIndex];
      const dur = Math.max(0.1, cue.endTime - cue.startTime);
      const progress = Math.min(1, this.liveCueElapsed / dur);
      const patch = this.computeParamsForCue(cue, progress);
      const t = cue.startTime + Math.min(dur, this.liveCueElapsed);
      this.currentTime = t;
      this.applyKeyframesToPatch(t, patch, this.recording, cue.startTime);
      this.listeners.onTimeUpdate?.(t, this.activeCueIndex);
      return { cue, paramPatch: patch, triggeredClicks: [], triggeredScene: null };
    }

    // Synced playback mode
    const lastCueEnd = this.track.cues.length > 0 ? this.track.cues[this.track.cues.length - 1].endTime : 180;
    const duration = Math.max(1, this.track.meta.duration || lastCueEnd);
    const t = ((timeSec % duration) + duration) % duration;
    const prevT = this.lastEvalTime;
    this.currentTime = t;

    let cue: ShowCue | null = null;
    const patch: Partial<SceneParams> = {};
    if (this.track.cues.length > 0) {
      let idx = this.track.cues.findIndex((c) => t >= c.startTime && t < c.endTime);
      if (idx < 0) idx = this.track.cues.length - 1;
      if (idx !== this.activeCueIndex) {
        this.activeCueIndex = idx;
        cue = this.track.cues[idx];
        this.listeners.onCueChange?.(cue, idx, cue.transition);
      } else {
        cue = this.track.cues[idx];
      }
      const dur = Math.max(0.1, cue.endTime - cue.startTime);
      const progress = Math.max(0, Math.min(1, (t - cue.startTime) / dur));
      Object.assign(patch, this.computeParamsForCue(cue, progress));
    }

    // Apply keyframe interpolation / stepped holds (respecting liveOverrides while recording)
    this.applyKeyframesToPatch(t, patch, this.recording, cue ? cue.startTime : 0);

    // Strip any live-overridden targets so the user's hands always win while recording
    if (this.recording && this.liveOverrides.size > 0) {
      for (const target of this.liveOverrides.keys()) {
        if (target.startsWith('custom.')) {
          if (patch.custom) delete patch.custom[target.slice(7)];
        } else {
          delete (patch as Record<string, unknown>)[target];
        }
      }
    }

    // Trigger scene-change & stage-click keyframes crossed during playback
    const triggeredClicks: Array<{ x: number; y: number }> = [];
    let triggeredScene: { sceneId: string; transition?: CueTransition } | null = null;
    const kfs = this.track.keyframes ?? [];
    if (prevT >= 0 && kfs.length > 0) {
      const wrapped = t < prevT - 0.5;
      for (const kf of kfs) {
        const crossed = wrapped
          ? (kf.time > prevT && kf.time <= duration) || (kf.time >= 0 && kf.time <= t)
          : kf.time > prevT && kf.time <= t;
        if (!crossed) continue;

        if (kf.kind === 'click' && !this.recording) {
          const val = kf.value as { x: number; y: number };
          if (val && typeof val.x === 'number' && typeof val.y === 'number') {
            triggeredClicks.push({ x: val.x, y: val.y });
          }
        } else if (kf.kind === 'scene' && !this.recording) {
          const val = kf.value as { sceneId: string; transition?: CueTransition };
          if (val && typeof val.sceneId === 'string') {
            triggeredScene = val;
          }
        }
      }
    }

    this.lastEvalTime = t;
    this.listeners.onTimeUpdate?.(t, this.activeCueIndex);
    return {
      cue,
      paramPatch: Object.keys(patch).length > 0 ? patch : null,
      triggeredClicks,
      triggeredScene,
    };
  }

  private applyKeyframesToPatch(t: number, patch: Partial<SceneParams>, skipOverrides: boolean, cueStartTime = 0): void {
    const kfs = this.track?.keyframes;
    if (!kfs || kfs.length === 0) return;

    const paramGroups = new Map<string, Keyframe[]>();
    const discreteLatest = new Map<string, Keyframe>();

    for (const kf of kfs) {
      if (kf.time < cueStartTime - 0.001) continue;
      if (skipOverrides && this.liveOverrides.has(kf.target)) continue;
      if (kf.kind === 'param') {
        let arr = paramGroups.get(kf.target);
        if (!arr) {
          arr = [];
          paramGroups.set(kf.target, arr);
        }
        arr.push(kf);
      } else if (kf.kind === 'color' || kf.kind === 'toggle') {
        if (kf.time <= t) {
          discreteLatest.set(kf.target, kf);
        }
      }
    }

    // Interpolate numeric param tracks
    for (const [target, arr] of paramGroups.entries()) {
      if (arr.length === 0) continue;
      let val: number;
      if (t <= arr[0].time) {
        // Hold before first keyframe only if within a short lead-in or always?
        // Only apply once playhead reaches or passes the first keyframe so cue defaults shine prior
        continue;
      } else if (t >= arr[arr.length - 1].time) {
        val = Number(arr[arr.length - 1].value);
      } else {
        let k0 = arr[0];
        let k1 = arr[arr.length - 1];
        for (let i = 0; i < arr.length - 1; i++) {
          if (t >= arr[i].time && t <= arr[i + 1].time) {
            k0 = arr[i];
            k1 = arr[i + 1];
            break;
          }
        }
        const span = Math.max(0.001, k1.time - k0.time);
        const u = Math.max(0, Math.min(1, (t - k0.time) / span));
        const e = applyEasing(u, k1.easing ?? 'easeInOutCubic');
        val = Number(k0.value) + (Number(k1.value) - Number(k0.value)) * e;
      }

      if (!Number.isFinite(val)) continue;
      if (target.startsWith('custom.')) {
        if (!patch.custom) patch.custom = {};
        patch.custom[target.slice(7)] = val;
      } else if (NUMERIC_SCENE_KEYS.has(target)) {
        (patch as Record<string, number>)[target] = val;
      }
    }

    // Apply stepped color & toggle keyframes
    for (const [target, kf] of discreteLatest.entries()) {
      if (target === 'palette' && typeof kf.value === 'string') {
        patch.palette = kf.value;
        patch.customColors = undefined;
      } else if (target === 'customColors' && Array.isArray(kf.value) && kf.value.length === 4) {
        patch.customColors = [...kf.value] as [string, string, string, string];
      } else if (target === 'decoFrame' && typeof kf.value === 'string') {
        patch.decoFrame = kf.value as DecoFrameStyle;
      } else if (target === 'decoMotif' && typeof kf.value === 'string') {
        patch.decoMotif = kf.value as DecoMotifStyle;
      } else if (target === 'audioFocus' && typeof kf.value === 'string') {
        patch.audioFocus = kf.value as AudioFocus;
      } else if (target === 'surfaceFinish' && typeof kf.value === 'string') {
        patch.surfaceFinish = kf.value as SurfaceFinish;
      } else if (target.startsWith('custom.')) {
        if (!patch.custom) patch.custom = {};
        patch.custom[target.slice(7)] = kf.value as string | boolean | number;
      }
    }
  }

  private computeParamsForCue(cue: ShowCue, progress: number): Partial<SceneParams> {
    const patch: Partial<SceneParams> = {
      ...cue.params,
      customColors: cue.params.customColors ? [...cue.params.customColors] as [string, string, string, string] : undefined,
      ...(cue.params.custom ? { custom: { ...cue.params.custom } } : {}),
    };
    if (cue.automation && cue.automation.length > 0) {
      for (const auto of cue.automation) {
        const k = applyEasing(progress, auto.curve ?? 'linear');
        const val = auto.from + (auto.to - auto.from) * k;
        if (typeof auto.param === 'string' && auto.param.startsWith('custom.')) {
          const subKey = auto.param.slice(7);
          if (!patch.custom) patch.custom = {};
          patch.custom[subKey] = val;
        } else {
          (patch as Record<keyof NumericSceneParams, number>)[auto.param as keyof NumericSceneParams] = val;
        }
      }
    }
    return patch;
  }

  public addCueFromCurrent(
    sceneId: string,
    sceneName: string,
    params: SceneParams,
    durationSec = 24,
  ): ShowCue {
    const track = this.ensureTrack();
    const lastEnd = track.cues.length > 0
      ? track.cues[track.cues.length - 1].endTime
      : 0;
    const cue: ShowCue = {
      id: genId('cue'),
      name: sceneName,
      startTime: Math.round(lastEnd * 10) / 10,
      endTime: Math.round((lastEnd + durationSec) * 10) / 10,
      sceneId,
      transition: { type: 'shape-morph', duration: 1.5, easing: 'easeInOutCubic' },
      params: { ...params, custom: { ...(params.custom ?? {}) } },
      automation: [],
    };
    track.cues.push(cue);
    if (cue.endTime > track.meta.duration) {
      track.meta.duration = cue.endTime;
    }
    this.listeners.onTrackLoad?.(track);
    return cue;
  }

  public exportTrackJson(): string {
    return JSON.stringify(
      this.track ?? { version: '1.0', meta: { title: 'Empty Show', duration: 0 }, cues: [], keyframes: [] },
      null,
      2,
    );
  }
}
