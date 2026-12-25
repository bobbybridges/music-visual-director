import type {
  CueTransition,
  EasingType,
  NumericSceneParams,
  SceneParams,
  ShowCue,
  ShowTrack,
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
}

export class TimelineDirector {
  private track: ShowTrack | null = null;
  private mode: DirectorMode = 'synced';
  private activeCueIndex = -1;
  private liveCueElapsed = 0;
  private currentTime = 0;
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

  public loadTrack(track: ShowTrack | null): void {
    if (track) {
      const sorted = {
        ...track,
        cues: [...track.cues].sort((a, b) => a.startTime - b.startTime),
      };
      this.track = sorted;
      this.activeCueIndex = -1;
      this.currentTime = 0;
      this.liveCueElapsed = 0;
      this.listeners.onTrackLoad?.(sorted);
      if (sorted.cues.length > 0) {
        this.triggerCue(0, { type: 'crossfade', duration: 0.6 });
      }
    } else {
      this.track = null;
      this.activeCueIndex = -1;
      this.listeners.onTrackLoad?.(null);
    }
  }

  public triggerCue(index: number, transitionOverride?: CueTransition): ShowCue | null {
    if (!this.track || index < 0 || index >= this.track.cues.length) return null;
    this.activeCueIndex = index;
    this.liveCueElapsed = 0;
    const cue = this.track.cues[index];
    this.currentTime = cue.startTime;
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

  public update(timeSec: number, dt: number): { cue: ShowCue | null; paramPatch: Partial<SceneParams> | null } {
    if (!this.track || this.track.cues.length === 0) {
      return { cue: null, paramPatch: null };
    }

    if (this.mode === 'live-cue') {
      if (this.activeCueIndex < 0) this.triggerCue(0);
      this.liveCueElapsed += dt;
      const cue = this.track.cues[this.activeCueIndex];
      const dur = Math.max(0.1, cue.endTime - cue.startTime);
      const progress = Math.min(1, this.liveCueElapsed / dur);
      const paramPatch = this.computeParamsForCue(cue, progress);
      this.listeners.onTimeUpdate?.(cue.startTime + Math.min(dur, this.liveCueElapsed), this.activeCueIndex);
      return { cue, paramPatch };
    }

    // Synced playback mode
    const duration = Math.max(1, this.track.meta.duration || this.track.cues[this.track.cues.length - 1].endTime);
    const t = ((timeSec % duration) + duration) % duration;
    this.currentTime = t;

    let idx = this.track.cues.findIndex((c) => t >= c.startTime && t < c.endTime);
    if (idx < 0) idx = this.track.cues.length - 1;

    if (idx !== this.activeCueIndex) {
      this.activeCueIndex = idx;
      const cue = this.track.cues[idx];
      this.listeners.onCueChange?.(cue, idx, cue.transition);
    }

    const cue = this.track.cues[idx];
    const dur = Math.max(0.1, cue.endTime - cue.startTime);
    const progress = Math.max(0, Math.min(1, (t - cue.startTime) / dur));
    this.listeners.onTimeUpdate?.(t, idx);
    return { cue, paramPatch: this.computeParamsForCue(cue, progress) };
  }

  private computeParamsForCue(cue: ShowCue, progress: number): Partial<SceneParams> {
    const patch: Partial<SceneParams> = {
      ...cue.params,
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
    if (!this.track) {
      this.track = {
        version: '1.0',
        meta: {
          title: 'Custom Live Set',
          duration: 0,
          moodArc: 'Custom concert arrangement',
        },
        cues: [],
      };
    }
    const lastEnd = this.track.cues.length > 0
      ? this.track.cues[this.track.cues.length - 1].endTime
      : 0;
    const cue: ShowCue = {
      id: `cue-${Date.now().toString(36)}`,
      name: sceneName,
      startTime: Math.round(lastEnd * 10) / 10,
      endTime: Math.round((lastEnd + durationSec) * 10) / 10,
      sceneId,
      transition: { type: 'crossfade', duration: 2.0, easing: 'easeInOutCubic' },
      params: { ...params },
      automation: [],
    };
    this.track.cues.push(cue);
    this.track.meta.duration = cue.endTime;
    this.listeners.onTrackLoad?.(this.track);
    return cue;
  }

  public exportTrackJson(): string {
    return JSON.stringify(this.track ?? { version: '1.0', meta: { title: 'Empty Show', duration: 0 }, cues: [] }, null, 2);
  }
}
