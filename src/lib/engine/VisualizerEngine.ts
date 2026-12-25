import {
  DEFAULT_SCENE_PARAMS,
  type AudioFeatures,
  type CueTransition,
  type CustomParamValues,
  type PointerState,
  type SceneDefinition,
  type SceneParams,
  type SelfTestError,
  type SelfTestResult,
} from '../types';
import { getPaletteColors } from '../palettes';
import { AudioAnalyzer } from '../audio/AudioAnalyzer';
import { JazzSynthDemo } from '../audio/JazzSynthDemo';
import { Canvas2DHost } from '../renderers/Canvas2DHost';
import { WebGLShaderHost } from '../renderers/WebGLShaderHost';
import { Three3DHost } from '../renderers/Three3DHost';
import { renderArtDecoStageLayer } from '../renderers/ArtDecoLayer';
import { renderSurfaceFinishOverlay } from '../renderers/SurfaceFinishLayer';
import { isGeometricTransition, renderGeometricTransition } from '../renderers/GeometricTransitions';
import { SceneRegistry } from './SceneRegistry';
import { TimelineDirector, applyEasing } from './TimelineDirector';

export interface VisualizerEngineOptions {
  scenes: SceneDefinition[];
  initialSceneId?: string;
  initialParams?: Partial<SceneParams>;
  onSceneChange?: (scene: SceneDefinition) => void;
  onStageClick?: (x: number, y: number) => void;
  onStats?: (stats: { fps: number; audio: AudioFeatures; sceneId: string }) => void;
}

export class VisualizerEngine {
  public readonly container: HTMLElement;
  public readonly displayCanvas: HTMLCanvasElement;
  private readonly displayCtx: CanvasRenderingContext2D;
  private readonly snapshotCanvas: HTMLCanvasElement;
  private readonly snapshotCtx: CanvasRenderingContext2D;

  public readonly audio: AudioAnalyzer;
  public readonly demo: JazzSynthDemo;
  public readonly registry: SceneRegistry;
  public readonly director: TimelineDirector;

  private readonly host2D: Canvas2DHost;
  private readonly hostGL: WebGLShaderHost;
  private readonly host3D: Three3DHost;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private params: SceneParams = { ...DEFAULT_SCENE_PARAMS, custom: {} };
  private activeScene: SceneDefinition | null = null;
  private sceneTime = 0;
  private customVec = new Float32Array(8);
  private pointer: PointerState = {
    x: 0.5,
    y: 0.5,
    ndcX: 0,
    ndcY: 0,
    vx: 0,
    vy: 0,
    isDown: false,
    clickPulse: 0,
    justClicked: false,
    clickX: 0.5,
    clickY: 0.5,
    clickCount: 0,
  };
  private prevPointerX = 0.5;
  private prevPointerY = 0.5;

  private transition: {
    active: boolean;
    type: CueTransition['type'];
    duration: number;
    elapsed: number;
    easing: NonNullable<CueTransition['easing']>;
    focalX: number;
    focalY: number;
    focalColor: string;
  } = {
    active: false,
    type: 'crossfade',
    duration: 1.5,
    elapsed: 0,
    easing: 'easeInOutCubic',
    focalX: 0.5,
    focalY: 0.5,
    focalColor: '#f5b951',
  };

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private prevBeatPulse = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private showClockEnabled = false;
  private showClockTime = 0;
  private externalTimeProvider: (() => number | null) | null = null;
  private onSceneChange?: (scene: SceneDefinition) => void;
  private onStageClick?: (x: number, y: number) => void;
  private onStats?: (stats: { fps: number; audio: AudioFeatures; sceneId: string }) => void;
  private directorRipples: Array<{ x: number; y: number; life: number; color: string }> = [];
  private hideDirectorRipples = false;
  private sceneElapsed = 0;
  private totalElapsed = 0;
  private lastUserPointerTime = -10;
  private autoClickCooldown = 0;
  private camZoom = 1.03;
  private camZoomVel = 0;
  private camRoll = 0;
  private camRollVel = 0;
  private camPanX = 0;
  private camPanY = 0;
  private hitFlash = 0;
  private invertFlash = 0;

  constructor(container: HTMLElement, options: VisualizerEngineOptions) {
    this.container = container;
    this.onSceneChange = options.onSceneChange;
    this.onStageClick = options.onStageClick;
    this.onStats = options.onStats;

    this.displayCanvas = document.createElement('canvas');
    this.displayCanvas.style.width = '100%';
    this.displayCanvas.style.height = '100%';
    this.displayCanvas.style.display = 'block';
    this.container.appendChild(this.displayCanvas);

    const ctx = this.displayCanvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Display Canvas2D unavailable');
    this.displayCtx = ctx;

    this.snapshotCanvas = document.createElement('canvas');
    const sctx = this.snapshotCanvas.getContext('2d', { alpha: false });
    if (!sctx) throw new Error('Snapshot Canvas2D unavailable');
    this.snapshotCtx = sctx;

    this.audio = new AudioAnalyzer();
    this.demo = new JazzSynthDemo(this.audio);
    this.registry = new SceneRegistry(options.scenes);
    this.director = new TimelineDirector();

    this.width = Math.max(320, container.clientWidth || window.innerWidth);
    this.height = Math.max(240, container.clientHeight || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.host2D = new Canvas2DHost(this.width, this.height, Math.min(this.dpr, 1.5));
    this.hostGL = new WebGLShaderHost(this.width, this.height);
    this.host3D = new Three3DHost(this.width, this.height);

    if (options.initialParams) {
      this.params = { ...this.params, ...options.initialParams };
    }

    this.resize();
    window.addEventListener('resize', this.handleResize);
    this.displayCanvas.addEventListener('pointermove', this.handlePointerMove);
    this.displayCanvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.addEventListener('pointerleave', this.handlePointerLeave);

    const startId = options.initialSceneId ?? this.registry.list()[0]?.meta.id;
    if (startId) {
      this.setScene(startId);
    }
  }

  private handleResize = (): void => {
    this.resize();
  };

  private updatePointerCoords(e: PointerEvent): { x: number; y: number } {
    const rect = this.displayCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.ndcX = x * 2 - 1;
    this.pointer.ndcY = 1 - y * 2;
    return { x, y };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    this.lastUserPointerTime = this.totalElapsed;
    this.updatePointerCoords(e);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.lastUserPointerTime = this.totalElapsed;
    const { x, y } = this.updatePointerCoords(e);
    this.pointer.isDown = true;
    this.pointer.justClicked = true;
    this.pointer.clickPulse = 1.0;
    this.pointer.clickX = x;
    this.pointer.clickY = y;
    this.pointer.clickCount++;
    if (this.director.isRecording()) {
      this.directorRipples.push({ x, y, life: 1.0, color: '#f43f5e' });
    }
    this.onStageClick?.(x, y);
  };

  public setHideDirectorRipples(hide: boolean): void {
    this.hideDirectorRipples = hide;
    if (hide) this.directorRipples.length = 0;
  }

  public injectClick(x: number, y: number, showRipple = true): void {
    const cx = Math.max(0, Math.min(1, x));
    const cy = Math.max(0, Math.min(1, y));
    this.pointer.x = cx;
    this.pointer.y = cy;
    this.pointer.ndcX = cx * 2 - 1;
    this.pointer.ndcY = 1 - cy * 2;
    this.pointer.justClicked = true;
    this.pointer.clickPulse = 1.0;
    this.pointer.clickX = cx;
    this.pointer.clickY = cy;
    this.pointer.clickCount++;
    if (showRipple && !this.hideDirectorRipples) {
      this.directorRipples.push({ x: cx, y: cy, life: 1.0, color: '#22d3ee' });
    }
  }

  public seekShowClock(timeSec: number): void {
    this.showClockTime = Math.max(0, timeSec);
    const res = this.director.evaluateAt(this.showClockTime);
    if (res.cue && res.cueChanged) {
      this.setScene(res.cue.sceneId, { type: 'crossfade', duration: 0.25 }, false);
    }
    if (res.paramPatch) {
      const mergedCustom = res.paramPatch.custom
        ? { ...(this.params.custom ?? {}), ...res.paramPatch.custom }
        : this.params.custom;
      this.params = { ...this.params, ...res.paramPatch, custom: mergedCustom };
    }
  }

  private handlePointerUp = (): void => {
    this.pointer.isDown = false;
  };

  private handlePointerLeave = (): void => {
    this.pointer.isDown = false;
  };

  public resize(): void {
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.displayCanvas.width = Math.floor(w * dpr);
    this.displayCanvas.height = Math.floor(h * dpr);
    this.displayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.snapshotCanvas.width = this.displayCanvas.width;
    this.snapshotCanvas.height = this.displayCanvas.height;

    this.host2D.resize(w, h, dpr);
    this.hostGL.resize(w, h);
    this.host3D.resize(w, h);
  }

  public setFixedSize(w: number, h: number, dpr = 1): void {
    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.displayCanvas.width = Math.floor(w * dpr);
    this.displayCanvas.height = Math.floor(h * dpr);
    this.displayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.snapshotCanvas.width = this.displayCanvas.width;
    this.snapshotCanvas.height = this.displayCanvas.height;

    this.host2D.resize(w, h, dpr);
    this.hostGL.resize(w, h);
    this.host3D.resize(w, h);
  }

  public stepOfflineFrame(
    timeSec: number,
    dt: number,
    freqDb: Float32Array,
    timeSamples: Float32Array,
    sampleRate = 44100,
  ): void {
    if (this.rafId !== null) this.stop();
    this.showClockEnabled = true;
    this.externalTimeProvider = () => timeSec;
    this.audio.setOfflineFrame(freqDb, timeSamples, sampleRate);
    this.stepFrame(dt);
  }

  public setTimeProvider(fn: (() => number | null) | null): void {
    this.externalTimeProvider = fn;
  }

  public setShowClockEnabled(enabled: boolean): void {
    this.showClockEnabled = enabled;
  }

  public setShowClockTime(sec: number): void {
    this.showClockTime = Math.max(0, sec);
  }

  public getParams(): SceneParams {
    return { ...this.params, custom: { ...(this.params.custom ?? {}) } };
  }

  public setParams(partial: Partial<SceneParams>): void {
    const mergedCustom = partial.custom
      ? { ...(this.params.custom ?? {}), ...partial.custom }
      : { ...(this.params.custom ?? {}) };
    this.params = { ...this.params, ...partial, custom: mergedCustom };
  }

  public setCustomParam(key: string, value: number | string | boolean): void {
    this.params = {
      ...this.params,
      custom: { ...(this.params.custom ?? {}), [key]: value },
    };
  }

  public resetSceneCustomParams(): void {
    if (!this.activeScene) return;
    this.params = {
      ...this.params,
      custom: this.buildDefaultCustom(this.activeScene),
    };
  }

  private buildDefaultCustom(def: SceneDefinition): CustomParamValues {
    const out: CustomParamValues = {};
    if (def.meta.customParams) {
      for (const p of def.meta.customParams) {
        out[p.key] = p.default;
      }
    }
    return out;
  }

  private packCustomVec(def: SceneDefinition, values: CustomParamValues): void {
    this.customVec.fill(0);
    const defs = def.meta.customParams;
    if (!defs) return;
    for (let i = 0; i < Math.min(8, defs.length); i++) {
      const p = defs[i];
      const v = values[p.key] ?? p.default;
      if (p.type === 'range') {
        this.customVec[i] = typeof v === 'number' ? v : p.default;
      } else if (p.type === 'toggle') {
        this.customVec[i] = v ? 1.0 : 0.0;
      } else if (p.type === 'select') {
        const idx = p.options.findIndex((o) => o.value === String(v));
        this.customVec[i] = idx >= 0 ? idx : 0;
      }
    }
  }

  public getActiveScene(): SceneDefinition | null {
    return this.activeScene;
  }

  public getFps(): number {
    return this.currentFps;
  }

  public setScene(sceneId: string, transition?: CueTransition, applyDefaults = false): boolean {
    const def = this.registry.get(sceneId);
    if (!def) {
      console.warn(`[VisualizerEngine] Unknown sceneId: ${sceneId}`);
      return false;
    }

    // Capture current frame into snapshot buffer + focal character point for seamless transitions
    if (this.activeScene && transition && transition.duration > 0.05) {
      const fp = this.activeScene.meta.engine === 'canvas2d' ? this.host2D.getFocalPoint() : null;
      const curPal = getPaletteColors(this.params.palette, this.params.hueShift, this.params.customColors);
      this.snapshotCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.snapshotCtx.drawImage(
        this.displayCanvas,
        0, 0, this.displayCanvas.width, this.displayCanvas.height,
        0, 0, this.snapshotCanvas.width, this.snapshotCanvas.height,
      );
      this.transition = {
        active: true,
        type: transition.type,
        duration: Math.max(0.25, transition.duration),
        elapsed: 0,
        easing: transition.easing ?? 'easeInOutCubic',
        focalX: fp ? Math.max(0.1, Math.min(0.9, fp.x)) : 0.5,
        focalY: fp ? Math.max(0.1, Math.min(0.9, fp.y)) : 0.5,
        focalColor: fp?.color ?? curPal.accent,
      };
    } else {
      this.transition.active = false;
    }

    this.activeScene = def;
    this.sceneTime = 0;
    this.sceneElapsed = 0;
    this.camZoom = 1.045;
    this.camZoomVel = 0.25;

    // Seed fresh scene-specific custom defaults when entering a new scene.
    // Keep modular Art Deco frame/motif sticky across manual browsing unless explicitly overridden.
    const defaultsCustom = this.buildDefaultCustom(def);
    const stickyDeco = {
      decoFrame: this.params.decoFrame ?? 'none',
      decoMotif: this.params.decoMotif ?? 'none',
      decoAccent: this.params.decoAccent ?? 0.6,
      decoLineWeight: this.params.decoLineWeight ?? 1.25,
      surfaceFinish: this.params.surfaceFinish ?? 'studio',
    };
    if (applyDefaults && def.meta.defaultParams) {
      this.params = {
        ...this.params,
        ...def.meta.defaultParams,
        decoFrame: def.meta.defaultParams.decoFrame !== undefined ? def.meta.defaultParams.decoFrame : stickyDeco.decoFrame,
        decoMotif: def.meta.defaultParams.decoMotif !== undefined ? def.meta.defaultParams.decoMotif : stickyDeco.decoMotif,
        decoAccent: def.meta.defaultParams.decoAccent !== undefined ? def.meta.defaultParams.decoAccent : stickyDeco.decoAccent,
        decoLineWeight: def.meta.defaultParams.decoLineWeight !== undefined ? def.meta.defaultParams.decoLineWeight : stickyDeco.decoLineWeight,
        surfaceFinish: def.meta.defaultParams.surfaceFinish !== undefined ? def.meta.defaultParams.surfaceFinish : stickyDeco.surfaceFinish,
        custom: { ...defaultsCustom, ...(def.meta.defaultParams.custom ?? {}) },
      };
    } else {
      this.params = {
        ...this.params,
        ...stickyDeco,
        custom: defaultsCustom,
      };
    }

    if (def.meta.engine === 'canvas2d' && def.create2D) {
      this.host2D.setScene(def.create2D);
    } else if (def.meta.engine === 'webgl2' && def.fragmentShader) {
      this.hostGL.setScene(def.meta.id, def.fragmentShader, def.resolutionScale ?? 1.0);
    } else if (def.meta.engine === 'three3d' && def.create3D) {
      this.host3D.setScene(def.create3D);
    }

    this.onSceneChange?.(def);
    return true;
  }

  public stepScene(delta: number): SceneDefinition | null {
    const list = this.registry.list();
    if (list.length === 0) return null;
    const idx = this.activeScene ? list.findIndex((s) => s.meta.id === this.activeScene!.meta.id) : 0;
    const nextIdx = (idx + delta + list.length) % list.length;
    const next = list[nextIdx];
    this.setScene(next.meta.id, { type: 'shape-morph', duration: 1.35 });
    return next;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.stepFrame(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private getActiveSourceCanvas(): HTMLCanvasElement {
    if (!this.activeScene) return this.host2D.canvas;
    if (this.activeScene.meta.engine === 'webgl2') return this.hostGL.canvas;
    if (this.activeScene.meta.engine === 'three3d') return this.host3D.canvas;
    return this.host2D.canvas;
  }

  private stepFrame(dt: number): AudioFeatures {
    // Update timeline director if active
    if (this.showClockEnabled) {
      const extTime = this.externalTimeProvider?.() ?? null;
      if (extTime !== null) {
        this.showClockTime = extTime;
      } else {
        this.showClockTime += dt;
      }
      const dir = this.director.update(this.showClockTime, dt);
      if (dir.triggeredScene) {
        this.setScene(
          dir.triggeredScene.sceneId,
          dir.triggeredScene.transition ?? { type: 'shape-morph', duration: 1.35 },
          false,
        );
      }
      if (dir.paramPatch) {
        const mergedCustom = dir.paramPatch.custom
          ? { ...(this.params.custom ?? {}), ...dir.paramPatch.custom }
          : this.params.custom;
        this.params = { ...this.params, ...dir.paramPatch, custom: mergedCustom };
      }
      if (dir.triggeredClicks.length > 0) {
        for (const clk of dir.triggeredClicks) {
          this.injectClick(clk.x, clk.y, true);
        }
      }
    }

    // Update smoothed pointer velocity & click impulse decay
    this.pointer.vx = (this.pointer.x - this.prevPointerX) / Math.max(0.001, dt);
    this.pointer.vy = (this.pointer.y - this.prevPointerY) / Math.max(0.001, dt);
    this.prevPointerX = this.pointer.x;
    this.prevPointerY = this.pointer.y;
    this.pointer.clickPulse = Math.max(0, this.pointer.clickPulse - dt * 2.1);

    this.totalElapsed += dt;
    this.sceneElapsed += dt;
    this.autoClickCooldown = Math.max(0, this.autoClickCooldown - dt);

    const audio = this.audio.sample(dt, this.params.audioFocus, this.params.reactivity);
    const beatTriggered = audio.beatPulse > 0.78 && this.prevBeatPulse <= 0.78;
    this.prevBeatPulse = audio.beatPulse;

    // Autonomous musical pointer steers parallax, lenses & gravity when user isn't hovering
    if (this.audio.getMode() !== 'idle' && (this.hideDirectorRipples || this.totalElapsed - this.lastUserPointerTime > 1.5)) {
      const tx = Math.max(0.16, Math.min(0.84, 0.5 + audio.cues.orientationAngle * 0.26 + Math.sin(audio.cues.barPhase * Math.PI * 2) * 0.14));
      const ty = Math.max(0.16, Math.min(0.84, 0.5 - (audio.dominantPitch - 0.5) * 0.34 + Math.cos(this.totalElapsed * 0.85) * 0.1));
      const lerpK = Math.min(1, dt * 3.8);
      this.pointer.x += (tx - this.pointer.x) * lerpK;
      this.pointer.y += (ty - this.pointer.y) * lerpK;
      this.pointer.ndcX = this.pointer.x * 2 - 1;
      this.pointer.ndcY = 1 - this.pointer.y * 2;
      if (this.autoClickCooldown <= 0 && (audio.cues.phraseHit || (audio.cues.bassHit && audio.cues.midHit))) {
        this.pointer.justClicked = true;
        this.pointer.clickPulse = 1.0;
        this.pointer.clickX = this.pointer.x;
        this.pointer.clickY = this.pointer.y;
        this.pointer.clickCount++;
        this.autoClickCooldown = 0.85;
      }
    }

    // Evolving live harmonic color breathing steered by pitch & phrase drift
    const liveHueShift =
      this.params.hueShift +
      audio.cues.harmonicHue * 0.75 * Math.min(1.4, this.params.reactivity) +
      Math.sin(this.sceneElapsed * 0.65) * 18 * Math.min(1, this.params.reactivity);
    const palette = getPaletteColors(this.params.palette, liveHueShift, this.params.customColors);

    // Elastic musical time-warp: scenes physically surge forward on kick/horn hits & breathe in quiet gaps
    const grooveSurge = 0.55 + audio.energy * 0.8 + audio.beatPulse * 1.55 + audio.cues.midPulse * 0.95 + audio.cues.treblePulse * 0.65;
    const timeScale = 1 + (grooveSurge - 1) * Math.min(1.25, this.params.reactivity * 0.78);
    this.sceneTime += dt * Math.max(0.05, this.params.speed) * timeScale;

    // Physics-sprung kinetic stage camera
    const reactK = Math.min(1.25, this.params.reactivity);
    if (audio.cues.bassHit || beatTriggered) {
      this.camZoomVel += (0.55 + audio.energy * 0.65) * reactK;
    }
    if (audio.cues.midHit) {
      this.camRollVel += audio.cues.orientationSign * (0.22 + audio.mid * 0.28) * reactK;
    }
    const targetZoom = 1.035 + audio.energy * 0.035;
    this.camZoomVel += (targetZoom - this.camZoom) * 42 * dt;
    this.camZoomVel *= Math.exp(-8.5 * dt);
    this.camZoom = Math.max(1.02, Math.min(1.18, this.camZoom + this.camZoomVel * dt));

    const targetRoll = audio.cues.orientationAngle * 0.032;
    this.camRollVel += (targetRoll - this.camRoll) * 32 * dt;
    this.camRollVel *= Math.exp(-7.5 * dt);
    this.camRoll = Math.max(-0.085, Math.min(0.085, this.camRoll + this.camRollVel * dt));

    const panTargX = Math.sin(this.totalElapsed * 0.55) * 0.014 * reactK;
    const panTargY = Math.cos(this.totalElapsed * 0.42) * 0.012 * reactK;
    this.camPanX += (panTargX - this.camPanX) * Math.min(1, dt * 3.0);
    this.camPanY += (panTargY - this.camPanY) * Math.min(1, dt * 3.0);

    // Beat-locked phrase accent flash & brief climax invert punch
    if (audio.cues.phraseHit) {
      this.hitFlash = Math.max(this.hitFlash, 0.55);
    }
    if (audio.cues.energyState === 'climax' && audio.cues.trebleHit && this.invertFlash <= 0) {
      this.invertFlash = 0.075;
    }
    this.hitFlash = Math.max(0, this.hitFlash - dt * 2.8);
    this.invertFlash = Math.max(0, this.invertFlash - dt);

    const finish = this.params.surfaceFinish ?? 'studio';
    const effectiveParams: SceneParams = (finish === 'archival-crisp' || finish === 'plotter-paper')
      ? { ...this.params, bloom: 0 }
      : this.params;

    if (this.activeScene) {
      const custom = effectiveParams.custom ?? {};
      const engine = this.activeScene.meta.engine;
      if (engine === 'canvas2d') {
        this.host2D.render(audio, effectiveParams, palette, this.sceneTime, dt, beatTriggered, this.pointer, custom);
      } else if (engine === 'webgl2') {
        this.packCustomVec(this.activeScene, custom);
        this.hostGL.render(audio, effectiveParams, palette, this.sceneTime, dt, this.pointer, this.customVec);
      } else if (engine === 'three3d') {
        this.host3D.render(audio, effectiveParams, palette, this.sceneTime, dt, beatTriggered, this.pointer, custom);
      }
    }
    this.pointer.justClicked = false;

    // Composite to visible display canvas (with transitions)
    const dctx = this.displayCtx;
    dctx.save();
    dctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    dctx.globalCompositeOperation = 'source-over';
    dctx.globalAlpha = 1;

    const activeSrc = this.getActiveSourceCanvas();

    if (this.transition.active) {
      this.transition.elapsed += dt;
      const rawT = Math.min(1, this.transition.elapsed / this.transition.duration);
      const t = applyEasing(rawT, this.transition.easing);
      const { type } = this.transition;

      if (isGeometricTransition(type)) {
        renderGeometricTransition({
          ctx: dctx,
          width: this.width,
          height: this.height,
          outgoing: this.snapshotCanvas,
          incoming: activeSrc,
          type,
          rawT,
          easedT: t,
          focalX: this.transition.focalX,
          focalY: this.transition.focalY,
          focalColor: this.transition.focalColor,
          palette,
          orientationSign: audio.cues.orientationSign,
        });
      } else if (type === 'crossfade') {
        dctx.drawImage(this.snapshotCanvas, 0, 0, this.width, this.height);
        dctx.globalAlpha = t;
        dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
      } else if (type === 'dissolve-black') {
        dctx.fillStyle = '#000000';
        dctx.fillRect(0, 0, this.width, this.height);
        if (t < 0.5) {
          dctx.globalAlpha = 1 - t * 2;
          dctx.drawImage(this.snapshotCanvas, 0, 0, this.width, this.height);
        } else {
          dctx.globalAlpha = (t - 0.5) * 2;
          dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
        }
      } else if (type === 'iris-wipe') {
        dctx.drawImage(this.snapshotCanvas, 0, 0, this.width, this.height);
        const maxR = Math.hypot(this.width, this.height) * 0.55;
        dctx.save();
        dctx.beginPath();
        dctx.arc(this.width * 0.5, this.height * 0.5, maxR * t, 0, Math.PI * 2);
        dctx.clip();
        dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
        dctx.restore();
      } else if (type === 'zoom-blend') {
        const sOut = 1 + t * 0.32;
        dctx.save();
        dctx.translate(this.width * 0.5, this.height * 0.5);
        dctx.scale(sOut, sOut);
        dctx.drawImage(this.snapshotCanvas, -this.width * 0.5, -this.height * 0.5, this.width, this.height);
        dctx.restore();

        const sIn = 0.85 + t * 0.15;
        dctx.save();
        dctx.globalAlpha = t;
        dctx.translate(this.width * 0.5, this.height * 0.5);
        dctx.scale(sIn, sIn);
        dctx.drawImage(activeSrc, -this.width * 0.5, -this.height * 0.5, this.width, this.height);
        dctx.restore();
      } else if (type === 'flash-cut') {
        dctx.drawImage(t < 0.3 ? this.snapshotCanvas : activeSrc, 0, 0, this.width, this.height);
        const flash = t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 0.3) / 0.7);
        dctx.fillStyle = palette.accent;
        dctx.globalAlpha = flash * 0.55;
        dctx.fillRect(0, 0, this.width, this.height);
      } else if (type === 'follow-zoom') {
        // Cinematic Wes-Anderson camera dive straight into the outgoing scene's tracked character/object
        const fx = this.transition.focalX * this.width;
        const fy = this.transition.focalY * this.height;
        const split = 0.52;
        if (rawT < split) {
          const p = applyEasing(rawT / split, 'easeInQuad');
          const zoom = 1 + p * 3.8;
          dctx.save();
          dctx.translate(fx, fy);
          dctx.scale(zoom, zoom);
          dctx.drawImage(this.snapshotCanvas, -fx, -fy, this.width, this.height);
          dctx.restore();
          // Golden viewfinder ring tightening on the subject
          dctx.save();
          dctx.strokeStyle = this.transition.focalColor;
          dctx.lineWidth = 3;
          dctx.globalAlpha = Math.sin(p * Math.PI);
          dctx.beginPath();
          dctx.arc(fx, fy, (1 - p * 0.7) * Math.min(this.width, this.height) * 0.24, 0, Math.PI * 2);
          dctx.stroke();
          dctx.restore();
          // Soft fade into incoming focal core
          dctx.globalAlpha = Math.pow(p, 2.2) * 0.85;
          dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
        } else {
          const p = applyEasing((rawT - split) / (1 - split), 'easeOutQuad');
          const zoom = 1.9 - p * 0.9;
          dctx.save();
          dctx.translate(this.width * 0.5, this.height * 0.5);
          dctx.scale(zoom, zoom);
          dctx.drawImage(activeSrc, -this.width * 0.5, -this.height * 0.5, this.width, this.height);
          dctx.restore();
          dctx.save();
          dctx.strokeStyle = this.transition.focalColor;
          dctx.lineWidth = 2.5;
          dctx.globalAlpha = (1 - p) * 0.7;
          dctx.beginPath();
          dctx.arc(this.width * 0.5, this.height * 0.5, (0.08 + p * 0.45) * Math.min(this.width, this.height), 0, Math.PI * 2);
          dctx.stroke();
          dctx.restore();
        }
      } else if (type === 'door-slide') {
        // Symmetrical brushed-brass & pastel double metro/atelier doors closing then parting open
        const under = rawT < 0.5 ? this.snapshotCanvas : activeSrc;
        dctx.drawImage(under, 0, 0, this.width, this.height);
        const closeT = rawT < 0.42
          ? applyEasing(rawT / 0.42, 'easeInOutCubic')
          : rawT > 0.58
            ? 1 - applyEasing((rawT - 0.58) / 0.42, 'easeInOutCubic')
            : 1;
        const doorW = this.width * 0.5 * closeT;
        const drawDoorLeaf = (x: number, w: number, isLeft: boolean) => {
          if (w <= 1) return;
          dctx.save();
          dctx.fillStyle = '#1b2833';
          dctx.fillRect(x, 0, w, this.height);
          // Warm brass vertical trim along seam
          const trimX = isLeft ? x + w - 10 : x;
          dctx.fillStyle = '#d4a359';
          dctx.fillRect(trimX, 0, 10, this.height);
          // Inner decorative panel frame
          if (w > 80) {
            dctx.strokeStyle = 'rgba(212, 163, 89, 0.45)';
            dctx.lineWidth = 3;
            dctx.strokeRect(x + 28, 36, w - 56, this.height - 72);
            // Rounded metro window porthole
            const winW = Math.min(w * 0.5, 160);
            const winH = this.height * 0.42;
            const winX = x + (w - winW) * 0.5;
            const winY = this.height * 0.16;
            dctx.fillStyle = 'rgba(255, 243, 199, 0.12)';
            dctx.beginPath();
            dctx.roundRect(winX, winY, winW, winH, 24);
            dctx.fill();
            dctx.strokeStyle = '#d4a359';
            dctx.lineWidth = 4;
            dctx.stroke();
          }
          dctx.restore();
        };
        drawDoorLeaf(0, doorW, true);
        drawDoorLeaf(this.width - doorW, doorW, false);
      } else if (type === 'water-morph') {
        // Undulating multi-layer liquid wave curtain with foaming crest sweeping smoothly upward
        dctx.drawImage(this.snapshotCanvas, 0, 0, this.width, this.height);
        const waveY = this.height * (1.12 - t * 1.24);
        dctx.save();
        dctx.beginPath();
        dctx.moveTo(0, this.height + 20);
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const x = u * this.width;
          const y = waveY + Math.sin(u * Math.PI * 5 + this.sceneTime * 5.2) * 26 + Math.cos(u * Math.PI * 9 - this.sceneTime * 3.8) * 12;
          dctx.lineTo(x, y);
        }
        dctx.lineTo(this.width, this.height + 20);
        dctx.closePath();
        dctx.clip();
        dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
        dctx.restore();
        // Glistening whitewater foam ribbon crest along the transition wave
        dctx.save();
        dctx.strokeStyle = palette.accent;
        dctx.lineWidth = 8;
        dctx.globalAlpha = 0.85;
        dctx.shadowColor = palette.primary;
        dctx.shadowBlur = 22;
        dctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const x = u * this.width;
          const y = waveY + Math.sin(u * Math.PI * 5 + this.sceneTime * 5.2) * 26 + Math.cos(u * Math.PI * 9 - this.sceneTime * 3.8) * 12;
          if (i === 0) dctx.moveTo(x, y);
          else dctx.lineTo(x, y);
        }
        dctx.stroke();
        dctx.restore();
      } else if (type === 'pan-dolly') {
        // Wes Anderson lateral single-take dollhouse tracking camera dolly
        const offset = Math.round(t * this.width);
        dctx.drawImage(this.snapshotCanvas, -offset, 0, this.width, this.height);
        dctx.drawImage(activeSrc, this.width - offset, 0, this.width, this.height);
        // Architectural cream & brass shared cutaway wall divider between rooms
        const wallX = this.width - offset;
        dctx.save();
        dctx.fillStyle = '#181410';
        dctx.fillRect(wallX - 18, 0, 36, this.height);
        dctx.fillStyle = '#d4a359';
        dctx.fillRect(wallX - 3, 0, 6, this.height);
        dctx.restore();
      } else if (type === 'curtain-iris') {
        // Vintage cinema circular aperture closing onto focal point then opening onto next world
        const fx = this.transition.focalX * this.width;
        const fy = this.transition.focalY * this.height;
        const maxR = Math.hypot(this.width, this.height) * 0.72;
        const isClosing = rawT < 0.5;
        const r = isClosing
          ? maxR * (1 - applyEasing(rawT * 2, 'easeInQuad'))
          : maxR * applyEasing((rawT - 0.5) * 2, 'easeOutQuad');
        const src = isClosing ? this.snapshotCanvas : activeSrc;
        const cx = isClosing ? fx : this.width * 0.5;
        const cy = isClosing ? fy : this.height * 0.5;
        dctx.fillStyle = '#07080d';
        dctx.fillRect(0, 0, this.width, this.height);
        dctx.save();
        dctx.beginPath();
        dctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2);
        dctx.clip();
        dctx.drawImage(src, 0, 0, this.width, this.height);
        dctx.restore();
        dctx.save();
        dctx.strokeStyle = this.transition.focalColor;
        dctx.lineWidth = 4;
        dctx.beginPath();
        dctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2);
        dctx.stroke();
        dctx.restore();
      }

      if (rawT >= 1) {
        this.transition.active = false;
      }
    } else if (this.params.reactivity > 0.05) {
      dctx.save();
      dctx.translate(this.width * (0.5 + this.camPanX), this.height * (0.5 + this.camPanY));
      dctx.rotate(this.camRoll);
      dctx.scale(this.camZoom, this.camZoom);
      dctx.drawImage(activeSrc, -this.width * 0.5, -this.height * 0.5, this.width, this.height);
      dctx.restore();
    } else {
      dctx.drawImage(activeSrc, 0, 0, this.width, this.height);
    }

    // Crisp musical accent wash & brief McLaren optical invert on climax hits
    if (this.hitFlash > 0.01) {
      dctx.save();
      dctx.globalAlpha = this.hitFlash * 0.16;
      dctx.fillStyle = palette.accent;
      dctx.fillRect(0, 0, this.width, this.height);
      dctx.restore();
    }
    if (this.invertFlash > 0.005) {
      dctx.save();
      dctx.globalCompositeOperation = 'difference';
      dctx.globalAlpha = 0.72;
      dctx.fillStyle = '#ffffff';
      dctx.fillRect(0, 0, this.width, this.height);
      dctx.restore();
    }

    // Modular Art Deco architectural frame & geometric linework stage layer
    renderArtDecoStageLayer(dctx, this.width, this.height, audio, this.params, palette, this.sceneTime);

    // Global surface finish overlay (archival-crisp / plotter-paper / 35mm film-celluloid)
    renderSurfaceFinishOverlay(dctx, this.width, this.height, this.params.surfaceFinish, palette, this.sceneTime, audio);

    // Visual director click ripples (recorded & replayed stage clicks)
    if (this.directorRipples.length > 0) {
      dctx.save();
      for (let i = this.directorRipples.length - 1; i >= 0; i--) {
        const rp = this.directorRipples[i];
        rp.life -= dt * 1.45;
        if (rp.life <= 0) {
          this.directorRipples.splice(i, 1);
          continue;
        }
        const rx = rp.x * this.width;
        const ry = rp.y * this.height;
        const r = (1 - rp.life) * 76 + 10;
        dctx.strokeStyle = rp.color;
        dctx.globalAlpha = rp.life * 0.85;
        dctx.lineWidth = 2.4;
        dctx.beginPath();
        dctx.arc(rx, ry, r, 0, Math.PI * 2);
        dctx.stroke();
        dctx.beginPath();
        dctx.moveTo(rx - 8, ry);
        dctx.lineTo(rx + 8, ry);
        dctx.moveTo(rx, ry - 8);
        dctx.lineTo(rx, ry + 8);
        dctx.stroke();
      }
      dctx.restore();
    }

    // Subtle global vignette for concert stage polish (skip in plotter-paper archival mode)
    if (this.params.surfaceFinish !== 'plotter-paper') {
      const grad = dctx.createRadialGradient(
        this.width * 0.5, this.height * 0.5, Math.min(this.width, this.height) * 0.36,
        this.width * 0.5, this.height * 0.5, Math.hypot(this.width, this.height) * 0.58,
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.34)');
      dctx.globalAlpha = 1;
      dctx.fillStyle = grad;
      dctx.fillRect(0, 0, this.width, this.height);
    }
    dctx.restore();

    // Stats update (~5 Hz)
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.2) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      this.onStats?.({
        fps: this.currentFps,
        audio,
        sceneId: this.activeScene?.meta.id ?? '',
      });
    }

    return audio;
  }

  public async runSelfTest(): Promise<SelfTestResult> {
    const start = performance.now();
    const list = this.registry.list();
    const errors: SelfTestError[] = [];
    const savedSceneId = this.activeScene?.meta.id;
    const savedParams = { ...this.params };
    const savedClock = this.showClockEnabled;
    this.showClockEnabled = false;

    let passed = 0;
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 16;
    sampleCanvas.height = 16;
    const sampleCtx = sampleCanvas.getContext('2d');

    for (const def of list) {
      try {
        this.hostGL.clearCompileError(def.meta.id);
        this.setScene(def.meta.id);
        // Render 2 frames
        this.stepFrame(0.032);
        this.stepFrame(0.032);

        if (def.meta.engine === 'webgl2') {
          if (!this.hostGL.isAvailable()) {
            errors.push({ sceneId: def.meta.id, engine: def.meta.engine, message: this.hostGL.getUnavailableReason() || 'WebGL2 unavailable' });
            continue;
          }
          const compErr = this.hostGL.getCompileErrors().get(def.meta.id);
          if (compErr) {
            errors.push({ sceneId: def.meta.id, engine: def.meta.engine, message: compErr });
            continue;
          }
        } else if (def.meta.engine === 'three3d' && !this.host3D.isAvailable()) {
          errors.push({ sceneId: def.meta.id, engine: def.meta.engine, message: this.host3D.getUnavailableReason() || 'Three.js unavailable' });
          continue;
        }

        // Check non-zero variance/content in output pixels
        if (sampleCtx) {
          sampleCtx.drawImage(this.getActiveSourceCanvas(), 0, 0, 16, 16);
          const data = sampleCtx.getImageData(0, 0, 16, 16).data;
          let sum = 0;
          for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
          if (sum === 0) {
            errors.push({ sceneId: def.meta.id, engine: def.meta.engine, message: 'Rendered completely black frame' });
            continue;
          }
        }
        passed++;
      } catch (err) {
        errors.push({
          sceneId: def.meta.id,
          engine: def.meta.engine,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // Restore original scene
    this.params = savedParams;
    this.showClockEnabled = savedClock;
    if (savedSceneId) this.setScene(savedSceneId);

    return {
      total: list.length,
      passed,
      failed: errors.length,
      errors,
      durationMs: Math.round(performance.now() - start),
    };
  }

  public dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.handleResize);
    this.displayCanvas.removeEventListener('pointermove', this.handlePointerMove);
    this.displayCanvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.displayCanvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.demo.dispose();
    this.audio.dispose();
    this.host2D.dispose();
    this.hostGL.dispose();
    this.host3D.dispose();
    this.displayCanvas.remove();
  }
}
