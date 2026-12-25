export type AudioFocus = 'full' | 'bass' | 'lowMid' | 'mid' | 'highMid' | 'treble' | 'beat';
export type AudioEnergyState = 'quiet' | 'groove' | 'swell' | 'climax';

export interface AudioCues {
  bassHit: boolean;
  midHit: boolean;
  trebleHit: boolean;
  phraseHit: boolean;
  bassPulse: number;        // 0..1 decaying bass transient envelope
  midPulse: number;         // 0..1 decaying horn/piano transient envelope
  treblePulse: number;      // 0..1 decaying cymbal/snare transient envelope
  phrasePulse: number;      // 0..1 decaying phrase/downbeat envelope
  beatCount: number;        // monotonic beat counter
  barBeat: number;          // 0..3 beat index inside 4-beat measure
  barPhase: number;         // 0..1 smooth progress across 4-beat measure
  phraseCount: number;      // monotonic 8-beat / novelty phrase counter
  musicalTime: number;      // BPM-locked continuous beat clock (beats elapsed)
  orientationSign: 1 | -1;  // flips cleanly on major phrase accents
  orientationAngle: number; // -1..1 smooth steering angle from spectral centroid & pitch
  harmonicHue: number;      // -60..+60 deg live harmonic color shift from pitch & centroid
  energyState: AudioEnergyState;
}

export interface AudioFeatures {
  sub: number;       // 20-60 Hz (0..1)
  bass: number;      // 60-250 Hz (0..1)
  lowMid: number;    // 250-600 Hz (0..1)
  mid: number;       // 600-2000 Hz (0..1)
  highMid: number;   // 2000-6000 Hz (0..1)
  treble: number;    // 6000-18000 Hz (0..1)
  energy: number;    // auto-gain smoothed RMS (0..1)
  rawEnergy: number; // raw RMS (0..1)
  spectralCentroid: number; // brightness (0..1)
  spectralFlux: number;     // transient novelty (0..1)
  spectralFlatness: number; // noisiness vs tonality (0..1)
  beatPulse: number;        // decaying impulse on onset (0..1)
  beatPhase: number;        // estimated beat cycle phase (0..1)
  bpm: number;
  dominantPitch: number;    // dominant bin index normalized (0..1)
  focusedEnergy: number;    // selected audioFocus value (0..1)
  waveform: Float32Array;   // 256 samples, -1..1
  spectrum: Float32Array;   // 128 log-spaced bins, 0..1
  cues: AudioCues;          // musical audio-cue triggers, orientations & timings
  time: number;             // elapsed visual time (seconds)
  dt: number;               // delta time clamped (seconds)
  frame: number;
  isIdle: boolean;
}

export interface NumericSceneParams {
  intensity: number;  // 0..2
  speed: number;      // 0..3
  complexity: number; // 0..1
  scale: number;      // 0.25..3
  symmetry: number;   // 0..1
  reactivity: number; // 0..2
  bloom: number;      // 0..1
  trail: number;      // 0..0.95
  rotation: number;   // -2..2
  hueShift: number;   // -180..180
}

export type CustomParamDef =
  | {
      type: 'range';
      key: string;
      label: string;
      min: number;
      max: number;
      step: number;
      default: number;
      description?: string;
    }
  | {
      type: 'select';
      key: string;
      label: string;
      options: Array<{ value: string; label: string }>;
      default: string;
      description?: string;
    }
  | {
      type: 'toggle';
      key: string;
      label: string;
      default: boolean;
      description?: string;
    };

export type CustomParamValues = Record<string, number | string | boolean>;

export interface PointerState {
  x: number;          // normalized 0..1
  y: number;          // normalized 0..1
  ndcX: number;       // -1..1
  ndcY: number;       // -1..1
  vx: number;
  vy: number;
  isDown: boolean;
  clickPulse: number; // decaying 0..1 impulse after click
  justClicked: boolean;
  clickX: number;     // normalized 0..1 of last click
  clickY: number;     // normalized 0..1 of last click
  clickCount: number;
}

export type DecoFrameStyle =
  | 'none'
  | 'proscenium'
  | 'chrysler-arch'
  | 'ziggurat-corner'
  | 'marquee-double'
  | 'diamond-keyline';

export type DecoMotifStyle =
  | 'none'
  | 'sunburst-rays'
  | 'fan-scales'
  | 'chevron-weave'
  | 'diamond-lattice'
  | 'compass-halo';

export type SurfaceFinish =
  | 'studio'
  | 'archival-crisp'
  | 'plotter-paper'
  | 'film-celluloid'
  | 'winter-snowfall'
  | 'holiday-garland';

export type CameraMotionMode = 'off' | 'orbit' | 'pan' | 'cinema';

export interface SceneParams extends NumericSceneParams {
  palette: string;
  customColors?: [string, string, string, string]; // [bg, primary, secondary, accent]
  audioFocus: AudioFocus;
  custom?: CustomParamValues;
  decoFrame?: DecoFrameStyle;
  decoMotif?: DecoMotifStyle;
  decoAccent?: number;     // 0..1
  decoLineWeight?: number; // 0.5..3
  surfaceFinish?: SurfaceFinish;
  autoDice?: boolean;
  cameraMotion?: CameraMotionMode;
}

export const DEFAULT_SCENE_PARAMS: SceneParams = {
  palette: 'midnight-jazz',
  intensity: 1.0,
  speed: 1.0,
  complexity: 0.5,
  scale: 1.0,
  symmetry: 0.5,
  reactivity: 1.0,
  bloom: 0.45,
  trail: 0.2,
  rotation: 0.25,
  hueShift: 0,
  audioFocus: 'full',
  custom: {},
  decoFrame: 'none',
  decoMotif: 'none',
  decoAccent: 0.6,
  decoLineWeight: 1.25,
  surfaceFinish: 'studio',
  autoDice: false,
  cameraMotion: 'orbit',
};

export const PARAM_RANGES: Record<keyof NumericSceneParams, { min: number; max: number; step: number; label: string }> = {
  intensity:  { min: 0,    max: 2,   step: 0.01, label: 'Intensity' },
  speed:      { min: 0,    max: 3,   step: 0.01, label: 'Speed' },
  complexity: { min: 0,    max: 1,   step: 0.01, label: 'Complexity' },
  scale:      { min: 0.25, max: 3,   step: 0.01, label: 'Scale' },
  symmetry:   { min: 0,    max: 1,   step: 0.01, label: 'Symmetry' },
  reactivity: { min: 0,    max: 2,   step: 0.01, label: 'Reactivity' },
  bloom:      { min: 0,    max: 1,   step: 0.01, label: 'Bloom' },
  trail:      { min: 0,    max: 0.95, step: 0.01, label: 'Trail' },
  rotation:   { min: -2,   max: 2,   step: 0.01, label: 'Rotation' },
  hueShift:   { min: -180, max: 180, step: 1,    label: 'Hue Shift' },
};

export type SceneCategory =
  | 'holiday'
  | 'fischinger'
  | 'mclaren'
  | 'whitney'
  | 'flat-math'
  | 'pbr3d'
  | 'gauntlet'
  | 'art-deco'
  | 'landmarks'
  | 'diagnostics'
  | 'slice-of-life'
  | 'escher'
  | 'oscilloscope'
  | 'euclidean'
  | 'jazz'
  | 'physics'
  | 'organic'
  | 'fractals2d'
  | 'fractals3d'
  | 'three3d'
  | 'shaders';

export const CATEGORY_LABELS: Record<SceneCategory, string> = {
  holiday: 'Holiday & Winter',
  fischinger: 'Oskar Fischinger',
  mclaren: 'Norman McLaren',
  whitney: 'John Whitney',
  'flat-math': 'Flat Infinite Math',
  pbr3d: 'PBR 3D & Models',
  gauntlet: 'Creative Gauntlet',
  'art-deco': 'Art Deco & Geometric',
  landmarks: 'Landmarks & Traffic',
  diagnostics: 'Instrument Diagnostics',
  'slice-of-life': 'Slice of Life',
  escher: 'Escher & Op-Art',
  oscilloscope: 'Oscilloscope',
  euclidean: 'Euclidean & Sacred',
  jazz: 'Jazz Stage & Retro',
  physics: 'Physics Sims',
  organic: 'Organic & Cellular',
  fractals2d: '2D Fractals & Chaos',
  fractals3d: '3D Fractals',
  three3d: '3D Worlds',
  shaders: 'Optics & Shaders',
};

export type SceneEngineType = 'canvas2d' | 'webgl2' | 'three3d';

export interface SceneMetadata {
  id: string;
  name: string;
  category: SceneCategory;
  engine: SceneEngineType;
  description: string;
  tags: string[];
  energyRange: [number, number];
  bestFor: string[];
  defaultParams?: Partial<SceneParams>;
  customParams?: CustomParamDef[];
  interactionHint?: string;
}

export interface PaletteColors {
  id: string;
  name: string;
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
  bgRgb: [number, number, number];
  primaryRgb: [number, number, number];
  secondaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  css: (hex: string, alpha: number) => string;
}

export interface Canvas2DContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  audio: AudioFeatures;
  params: SceneParams;
  palette: PaletteColors;
  sceneTime: number;
  dt: number;
  beatTriggered: boolean;
  pointer: PointerState;
  custom: CustomParamValues;
}

export interface FocalPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  color?: string;
  label?: string;
}

export interface Canvas2DSceneInstance {
  init?: (width: number, height: number) => void;
  resize?: (width: number, height: number) => void;
  render: (rc: Canvas2DContext) => void;
  getFocalPoint?: () => FocalPoint | null;
  dispose?: () => void;
}

export interface Three3DContext {
  THREE: typeof import('three');
  scene: import('three').Scene;
  camera: import('three').PerspectiveCamera;
  renderer: import('three').WebGLRenderer;
  width: number;
  height: number;
  audio: AudioFeatures;
  params: SceneParams;
  palette: PaletteColors;
  sceneTime: number;
  dt: number;
  beatTriggered: boolean;
  pointer: PointerState;
  custom: CustomParamValues;
}

export interface Three3DSceneInstance {
  init: (ctx: Three3DContext) => void;
  update: (ctx: Three3DContext) => void;
  resize?: (width: number, height: number, camera: import('three').PerspectiveCamera) => void;
  dispose?: (scene: import('three').Scene) => void;
}

export interface SceneDefinition {
  meta: SceneMetadata;
  create2D?: () => Canvas2DSceneInstance;
  fragmentShader?: string;
  create3D?: () => Three3DSceneInstance;
  resolutionScale?: number;
}

export type TransitionType =
  | 'shape-morph'
  | 'deco-fan-unfold'
  | 'diamond-tile-morph'
  | 'kaleido-shard-morph'
  | 'chevron-louver-wipe'
  | 'ziggurat-iris'
  | 'ribbon-weave-morph'
  | 'crossfade'
  | 'dissolve-black'
  | 'iris-wipe'
  | 'flash-cut'
  | 'zoom-blend'
  | 'follow-zoom'
  | 'door-slide'
  | 'water-morph'
  | 'pan-dolly'
  | 'curtain-iris';
export type EasingType = 'linear' | 'easeInQuad' | 'easeOutQuad' | 'easeInOutCubic' | 'sinePulse';

export interface ParamAutomation {
  param: keyof NumericSceneParams | `custom.${string}`;
  from: number;
  to: number;
  curve?: EasingType;
}

export interface CueTransition {
  type: TransitionType;
  duration: number;
  easing?: EasingType;
}

export interface ShowCue {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  sceneId: string;
  transition?: CueTransition;
  params: Partial<SceneParams>;
  automation?: ParamAutomation[];
  notes?: string;
}

export type KeyframeKind = 'param' | 'color' | 'toggle' | 'scene' | 'click';

export interface Keyframe {
  id: string;
  time: number; // seconds along song timeline
  kind: KeyframeKind;
  target: string; // e.g. 'intensity', 'hueShift', 'decoAccent', 'custom.rayCount', 'palette', 'customColors', 'decoFrame', 'decoMotif', 'audioFocus', 'scene', 'stageClick'
  value:
    | number
    | string
    | boolean
    | [string, string, string, string]
    | { x: number; y: number }
    | { sceneId: string; transition?: CueTransition };
  easing?: EasingType;
  label?: string;
}

export interface ShowTrackMeta {
  title: string;
  artist?: string;
  duration: number;
  bpm?: number;
  timeSignature?: string;
  moodArc?: string;
  globalPalette?: string;
  audioUrl?: string;
}

export interface ShowTrack {
  version: '1.0';
  meta: ShowTrackMeta;
  cues: ShowCue[];
  keyframes?: Keyframe[];
}

export interface OfflineAnalysisSection {
  index: number;
  startTime: number;
  endTime: number;
  duration: number;
  avgEnergy: number;
  energyLabel: 'quiet' | 'low' | 'medium' | 'high' | 'peak';
  brightness: number;
  bassRatio: number;
  midRatio: number;
  trebleRatio: number;
  onsetDensity: number;
  suggestedFocus: AudioFocus;
}

export interface OfflineSongAnalysis {
  fileName: string;
  duration: number;
  sampleRate: number;
  estimatedBpm: number;
  overallEnergy: number;
  peakTime: number;
  sections: OfflineAnalysisSection[];
  timeline: Array<{
    t: number;
    rms: number;
    bass: number;
    mid: number;
    treble: number;
    brightness: number;
    flux: number;
  }>;
}

export interface SelfTestError {
  sceneId: string;
  engine: SceneEngineType;
  message: string;
}

export interface SelfTestResult {
  total: number;
  passed: number;
  failed: number;
  errors: SelfTestError[];
  durationMs: number;
}
