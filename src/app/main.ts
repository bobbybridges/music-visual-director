import './styles.css';
import {
  ALL_SCENES,
  CustomModelStore,
  VisualizerEngine,
  type JazzGrooveId,
  type SceneParams,
  type ShowTrack,
} from '../lib';
import { TopBar } from './ui/TopBar';
import { SceneBrowser } from './ui/SceneBrowser';
import { ParamPanel } from './ui/ParamPanel';
import { TimelinePanel } from './ui/TimelinePanel';
import { AIDirectorModal } from './ui/AIDirectorModal';

const appEl = document.getElementById('app')!;
const stageEl = document.createElement('div');
stageEl.id = 'stage';
appEl.appendChild(stageEl);

const hudEl = document.createElement('div');
hudEl.className = 'hud-layer';
appEl.appendChild(hudEl);

const hintEl = document.createElement('div');
hintEl.className = 'concert-hint';
hintEl.textContent = 'Concert Mode · H: UI · Space: Play/Next Cue · R: Record · K: Stamp Key · [ / ]: Step Scene';
appEl.appendChild(hintEl);

const audioEl = document.createElement('audio');
audioEl.crossOrigin = 'anonymous';
audioEl.style.display = 'none';
appEl.appendChild(audioEl);
audioEl.addEventListener('ended', () => {
  isPlaying = false;
  engine?.audio.setPlaying(false);
  topBar?.setPlaying(false);
});

const paramsUrl = new URLSearchParams(window.location.search);
const isProjectorWindow = paramsUrl.get('projector') === '1';
const isOfflineRender = paramsUrl.get('offline') === '1';
const initialSceneId = paramsUrl.get('scene') || 'deco-chrysler-spire';
let sourceMode: 'demo' | 'file' | 'mic' = 'demo';
let isPlaying = false;
let hudHidden = paramsUrl.get('concert') === '1' || isProjectorWindow || isOfflineRender;

const stageChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nocturne-viz-stage') : null;
const broadcastState = (kind: 'scene' | 'params', payload: unknown) => {
  if (isProjectorWindow || !stageChannel) return;
  stageChannel.postMessage({ kind, payload });
};

const showHint = () => {
  hintEl.classList.add('show');
  window.setTimeout(() => hintEl.classList.remove('show'), 2600);
};

let paramPanel: ParamPanel;
let browser: SceneBrowser;
let topBar: TopBar;
let timeline: TimelinePanel;
let engine: VisualizerEngine;

const getPlayheadTime = (): number => {
  if (sourceMode === 'file' && audioEl.src) return audioEl.currentTime;
  if (sourceMode === 'demo' && engine.demo.isPlaying()) return engine.demo.getCurrentTime();
  return engine.director.getCurrentTime();
};

const NUMERIC_KEYS = new Set([
  'intensity', 'speed', 'complexity', 'scale', 'symmetry',
  'reactivity', 'bloom', 'trail', 'rotation', 'hueShift',
  'decoAccent', 'decoLineWeight',
]);

const recordParamPatch = (patch: Partial<SceneParams>) => {
  if (!engine.director.isRecording()) return;
  const t = getPlayheadTime();
  for (const [key, val] of Object.entries(patch)) {
    if (key === 'custom' && val && typeof val === 'object') {
      for (const [ck, cv] of Object.entries(val as Record<string, unknown>)) {
        if (typeof cv === 'number') {
          engine.director.recordKeyframe({ time: t, kind: 'param', target: `custom.${ck}`, value: cv, easing: 'easeInOutCubic' });
        } else if (typeof cv === 'boolean' || typeof cv === 'string') {
          engine.director.recordKeyframe({ time: t, kind: 'toggle', target: `custom.${ck}`, value: cv });
        }
      }
    } else if (NUMERIC_KEYS.has(key) && typeof val === 'number') {
      engine.director.recordKeyframe({ time: t, kind: 'param', target: key, value: val, easing: 'easeInOutCubic' });
    } else if (key === 'palette' && typeof val === 'string') {
      engine.director.recordKeyframe({ time: t, kind: 'color', target: 'palette', value: val });
    } else if (key === 'customColors') {
      if (Array.isArray(val) && val.length === 4) {
        engine.director.recordKeyframe({
          time: t,
          kind: 'color',
          target: 'customColors',
          value: [...val] as [string, string, string, string],
        });
      } else if (val === undefined) {
        engine.director.recordKeyframe({ time: t, kind: 'color', target: 'palette', value: engine.getParams().palette });
      }
    } else if ((key === 'decoFrame' || key === 'decoMotif' || key === 'audioFocus' || key === 'surfaceFinish' || key === 'cameraMotion') && typeof val === 'string') {
      engine.director.recordKeyframe({ time: t, kind: 'toggle', target: key, value: val });
    } else if (key === 'autoDice' && typeof val === 'boolean') {
      engine.director.recordKeyframe({ time: t, kind: 'toggle', target: key, value: val });
    }
  }
};

engine = new VisualizerEngine(stageEl, {
  scenes: ALL_SCENES,
  initialSceneId,
  onSceneChange: (scene) => {
    topBar?.setScene(scene);
    browser?.setActiveScene(scene.meta.id);
    if (scene.meta.defaultParams && (!engine || !engine.director.getTrack())) {
      engine?.setParams(scene.meta.defaultParams);
    }
    if (engine) {
      paramPanel?.setScene(scene, engine.getParams());
      broadcastState('scene', { sceneId: scene.meta.id });
    }
  },
  onStageClick: (x, y) => {
    if (engine.director.isRecording()) {
      engine.director.recordKeyframe({
        time: getPlayheadTime(),
        kind: 'click',
        target: 'stageClick',
        value: { x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) },
        label: 'Stage Click',
      });
    }
  },
  onStats: ({ fps, audio }) => {
    topBar?.updateStats(fps, audio);
    paramPanel?.sync(engine.getParams());
  },
  onDiceRolled: (rolled) => {
    paramPanel?.sync(engine.getParams());
    paramPanel?.pulseDiceIndicator();
    broadcastState('params', rolled);
  },
});

const togglePlay = () => {
  if (sourceMode === 'demo') {
    if (engine.demo.isPlaying()) {
      engine.demo.pause();
      isPlaying = false;
    } else {
      engine.demo.start();
      isPlaying = true;
    }
  } else if (sourceMode === 'file') {
    if (!audioEl.src) return;
    if (audioEl.paused) {
      engine.audio.attachMediaElement(audioEl);
      void audioEl.play();
      engine.audio.setPlaying(true);
      isPlaying = true;
    } else {
      audioEl.pause();
      engine.audio.setPlaying(false);
      isPlaying = false;
    }
  }
  topBar.setPlaying(isPlaying);
  engine.setShowClockEnabled(isPlaying || engine.director.getMode() === 'live-cue');
};

const toggleRecord = () => {
  const next = !engine.director.isRecording();
  if (next && !isPlaying) {
    if (sourceMode === 'file' && audioEl.src) {
      engine.audio.attachMediaElement(audioEl);
      void audioEl.play();
      engine.audio.setPlaying(true);
      isPlaying = true;
      topBar.setPlaying(true);
    } else if (sourceMode === 'demo') {
      engine.demo.start();
      isPlaying = true;
      topBar.setPlaying(true);
    }
  }
  engine.director.setRecording(next);
  if (next) engine.setShowClockEnabled(true);
};

const stampSnapshot = () => {
  const t = getPlayheadTime();
  const p = engine.getParams();
  if (p.customColors) {
    engine.director.addKeyframe({ time: t, kind: 'color', target: 'customColors', value: [...p.customColors] as [string, string, string, string] });
  } else {
    engine.director.addKeyframe({ time: t, kind: 'color', target: 'palette', value: p.palette });
  }
  if (p.decoFrame) engine.director.addKeyframe({ time: t, kind: 'toggle', target: 'decoFrame', value: p.decoFrame });
  if (p.decoMotif) engine.director.addKeyframe({ time: t, kind: 'toggle', target: 'decoMotif', value: p.decoMotif });
  (['intensity', 'scale', 'hueShift', 'bloom'] as const).forEach((k) => {
    engine.director.addKeyframe({ time: t, kind: 'param', target: k, value: p[k], easing: 'easeInOutCubic' });
  });
};

const attachAudioUrl = async (url: string): Promise<boolean> => {
  try {
    const resp = await fetch(url, { method: 'HEAD' });
    if (!resp.ok) return false;
    engine.demo.pause();
    engine.audio.disconnectMic();
    sourceMode = 'file';
    topBar.setSourceActive('file');
    audioEl.src = url;
    audioEl.currentTime = 0;
    audioEl.load();
    isPlaying = false;
    topBar.setPlaying(false);
    return true;
  } catch {
    return false;
  }
};

const loadShowFromUrl = async (url: string) => {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const track = (await resp.json()) as ShowTrack;
    engine.director.loadTrack(track);
    timeline.setPresetValue(url);
    engine.setShowClockEnabled(true);
    engine.setShowClockTime(0);
    if (sourceMode === 'demo') engine.demo.setCurrentTime(0);
    const targetAudio = paramsUrl.get('audio') || track.meta.audioUrl;
    if (targetAudio && !isOfflineRender) {
      await attachAudioUrl(targetAudio);
    }
  } catch (err) {
    console.warn('[App] Could not load show:', err);
  }
};

const loadShowFromText = (text: string): { ok: boolean; error?: string } => {
  try {
    const parsed = JSON.parse(text) as ShowTrack;
    if (!parsed || parsed.version !== '1.0' || !Array.isArray(parsed.cues) || parsed.cues.length === 0) {
      return { ok: false, error: 'Show JSON must have version "1.0" and non-empty cues array.' };
    }
    engine.director.loadTrack(parsed);
    engine.setShowClockEnabled(true);
    engine.setShowClockTime(0);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' };
  }
};

engine.setTimeProvider(() => {
  if (engine.director.getMode() === 'live-cue') return null;
  if (sourceMode === 'file' && !audioEl.paused && audioEl.src) return audioEl.currentTime;
  if (sourceMode === 'demo' && engine.demo.isPlaying()) return engine.demo.getCurrentTime();
  return null;
});

engine.director.setListeners({
  onTrackLoad: (track) => {
    timeline.renderTrack(track, engine.director.getActiveCueIndex());
  },
  onCueChange: (cue, index, transition) => {
    engine.setScene(cue.sceneId, transition ?? { type: 'shape-morph', duration: 1.5 }, false);
    if (cue.params) engine.setParams(cue.params);
    paramPanel.sync(engine.getParams());
    timeline.updateProgress(cue.startTime, index);
  },
  onTimeUpdate: (t, idx) => {
    timeline.updateProgress(t, idx);
  },
  onKeyframesChange: (kfs) => {
    timeline.renderKeyframes(kfs);
  },
  onRecordStateChange: (rec) => {
    topBar.setRecording(rec);
    paramPanel.setRecording(rec);
    timeline.setRecording(rec);
  },
});

topBar = new TopBar({
  onTogglePlay: togglePlay,
  onSourceChange: (src) => {
    if (src !== 'demo') engine.demo.pause();
    if (src !== 'file') audioEl.pause();
    if (src !== 'mic') engine.audio.disconnectMic();
    sourceMode = src;
    isPlaying = false;
    topBar.setPlaying(false);
  },
  onGrooveChange: (g: JazzGrooveId) => {
    engine.demo.setGroove(g);
  },
  onFileSelected: (file: File) => {
    sourceMode = 'file';
    engine.demo.pause();
    engine.audio.disconnectMic();
    audioEl.src = URL.createObjectURL(file);
    engine.audio.attachMediaElement(audioEl);
    void audioEl.play();
    engine.audio.setPlaying(true);
    isPlaying = true;
    topBar.setPlaying(true);
    engine.setShowClockEnabled(true);
  },
  onMicToggle: async () => {
    try {
      engine.demo.pause();
      audioEl.pause();
      await engine.audio.attachMicrophone();
      sourceMode = 'mic';
      isPlaying = true;
      topBar.setPlaying(true);
    } catch (err) {
      console.warn('[App] Mic denied:', err);
      sourceMode = 'demo';
      topBar.setSourceActive('demo');
    }
  },
  onToggleLeft: () => browser.el.classList.toggle('collapsed'),
  onToggleRight: () => paramPanel.el.classList.toggle('collapsed'),
  onToggleTimeline: () => timeline.el.classList.toggle('collapsed'),
  onOpenAIDirector: () => aiModal.open(),
  onOpenProjector: () => {
    window.open(`${window.location.pathname}?projector=1&concert=1&scene=${encodeURIComponent(engine.getActiveScene()?.meta.id ?? initialSceneId)}`, 'nocturne-projector', 'width=1280,height=720');
  },
  onToggleConcert: () => {
    hudHidden = !hudHidden;
    hudEl.classList.toggle('hidden', hudHidden);
    engine.setHideDirectorRipples(isOfflineRender || hudHidden);
    if (hudHidden) showHint();
  },
  onToggleFullscreen: () => {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  },
});

const selectSceneWithOptionalRecord = (sceneId: string, sceneName: string, transitionType: Parameters<VisualizerEngine['setScene']>[1]) => {
  if (engine.director.isRecording()) {
    engine.director.recordKeyframe({
      time: getPlayheadTime(),
      kind: 'scene',
      target: 'scene',
      value: { sceneId, transition: transitionType },
      label: sceneName,
    });
    engine.setShowClockEnabled(true);
  } else {
    engine.setShowClockEnabled(false);
  }
  engine.setScene(sceneId, transitionType, true);
  const sc = engine.getActiveScene();
  if (sc) paramPanel.setScene(sc, engine.getParams());
};

browser = new SceneBrowser(
  engine.registry,
  (scene, transitionType) => {
    selectSceneWithOptionalRecord(
      scene.meta.id,
      scene.meta.name,
      { type: transitionType, duration: transitionType === 'door-slide' || transitionType === 'pan-dolly' ? 1.8 : 1.45 },
    );
  },
  (transitionType) => {
    const list = engine.registry.list();
    const pick = list[Math.floor(Math.random() * list.length)];
    selectSceneWithOptionalRecord(pick.meta.id, pick.meta.name, { type: transitionType, duration: 1.45 });
  },
  (nextScene, transitionType) => {
    selectSceneWithOptionalRecord(nextScene.meta.id, nextScene.meta.name, { type: transitionType, duration: 1.45 });
  },
);

paramPanel = new ParamPanel(
  engine.getParams(),
  (patch) => {
    engine.setParams(patch);
    recordParamPatch(patch);
    broadcastState('params', patch);
    paramPanel.sync(engine.getParams());
  },
  (key, val) => {
    engine.setCustomParam(key, val);
    recordParamPatch({ custom: { [key]: val } });
    broadcastState('params', { custom: { [key]: val } });
  },
  () => {
    engine.resetSceneCustomParams();
    engine.setParams({ decoFrame: 'none', decoMotif: 'none', decoAccent: 0.6, decoLineWeight: 1.25, customColors: undefined, surfaceFinish: 'studio' });
    const sc = engine.getActiveScene();
    if (sc?.meta.defaultParams) engine.setParams(sc.meta.defaultParams);
    paramPanel.sync(engine.getParams());
  },
  (target, value) => {
    engine.director.addKeyframe({
      time: getPlayheadTime(),
      kind: 'param',
      target,
      value,
      easing: 'easeInOutCubic',
    });
  },
  (file) => {
    void CustomModelStore.loadGlbFromFile(file).then(() => {
      engine.setScene('pbr-glb-model-stage', { type: 'shape-morph', duration: 1.2 }, true);
    });
  },
  () => {
    const rolled = engine.rollDice(true);
    recordParamPatch(rolled);
    broadcastState('params', rolled);
    paramPanel.sync(engine.getParams());
  },
);

timeline = new TimelinePanel({
  onModeChange: (mode) => {
    engine.director.setMode(mode);
    engine.setShowClockEnabled(true);
  },
  onTriggerCue: (index) => {
    const cue = engine.director.triggerCue(index);
    if (cue) {
      if (sourceMode === 'file' && audioEl.src) audioEl.currentTime = cue.startTime;
      if (sourceMode === 'demo') engine.demo.setCurrentTime(cue.startTime);
      engine.setShowClockTime(cue.startTime);
      engine.setShowClockEnabled(true);
    }
  },
  onNextCue: () => {
    engine.director.nextCue();
    engine.setShowClockEnabled(true);
  },
  onPrevCue: () => {
    engine.director.prevCue();
    engine.setShowClockEnabled(true);
  },
  onLoadPreset: (url) => { void loadShowFromUrl(url); },
  onAddCue: () => {
    const sc = engine.getActiveScene();
    if (!sc) return;
    engine.director.addCueFromCurrent(sc.meta.id, sc.meta.name, engine.getParams(), 24);
  },
  onImportJson: loadShowFromText,
  onExportJson: () => {
    const blob = new Blob([engine.director.exportTrackJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jazz-show.show.json';
    a.click();
  },
  onToggleRecord: toggleRecord,
  onSeek: (timeSec) => {
    if (sourceMode === 'file' && audioEl.src) audioEl.currentTime = timeSec;
    if (sourceMode === 'demo') engine.demo.setCurrentTime(timeSec);
    engine.seekShowClock(timeSec);
    paramPanel.sync(engine.getParams());
  },
  onStampSnapshot: stampSnapshot,
  onQuantize: () => {
    const bpm = engine.director.getTrack()?.meta.bpm || 116;
    engine.director.quantizeKeyframes(bpm, 1);
  },
  onUpdateKeyframe: (id, patch) => {
    engine.director.updateKeyframe(id, patch);
    engine.seekShowClock(engine.director.getCurrentTime());
    paramPanel.sync(engine.getParams());
  },
  onDeleteKeyframe: (id) => {
    engine.director.deleteKeyframe(id);
  },
  onDuplicateKeyframe: (id, offsetSec) => {
    engine.director.duplicateKeyframe(id, offsetSec);
  },
  onClearKeyframes: () => {
    engine.director.clearKeyframes();
  },
  onTestClick: (x, y) => {
    engine.injectClick(x, y, true);
  },
  getScenes: () => engine.registry.list(),
  getActiveScene: () => engine.getActiveScene(),
});

const aiModal = new AIDirectorModal(loadShowFromText);

hudEl.append(topBar.el, browser.el, paramPanel.el, timeline.el);
appEl.appendChild(aiModal.el);

if (isOfflineRender || hudHidden) {
  engine.setHideDirectorRipples(true);
}
if (hudHidden) {
  hudEl.classList.add('hidden');
  showHint();
}

const activeInit = engine.getActiveScene();
if (activeInit) {
  topBar.setScene(activeInit);
  browser.setActiveScene(activeInit.meta.id);
  paramPanel.setScene(activeInit, engine.getParams());
}

// Drag & drop audio or show JSON onto viewport
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', async (e) => {
  e.preventDefault();
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  if (f.name.endsWith('.json')) {
    loadShowFromText(await f.text());
  } else if (f.name.toLowerCase().endsWith('.glb') || f.name.toLowerCase().endsWith('.gltf')) {
    await CustomModelStore.loadGlbFromFile(f);
    engine.setScene('pbr-glb-model-stage', { type: 'shape-morph', duration: 1.2 }, true);
  } else if (f.type.startsWith('audio/')) {
    sourceMode = 'file';
    topBar.setSourceActive('file');
    audioEl.src = URL.createObjectURL(f);
    engine.audio.attachMediaElement(audioEl);
    void audioEl.play();
    engine.audio.setPlaying(true);
    isPlaying = true;
    topBar.setPlaying(true);
  }
});

// Global concert & director keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'h' || e.key === 'H') {
    hudHidden = !hudHidden;
    hudEl.classList.toggle('hidden', hudHidden);
    engine.setHideDirectorRipples(isOfflineRender || hudHidden);
    if (hudHidden) showHint();
  } else if (e.key === 'f' || e.key === 'F') {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    toggleRecord();
  } else if (e.key === 'k' || e.key === 'K') {
    e.preventDefault();
    stampSnapshot();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && timeline.getSelectedKeyframeId()) {
    e.preventDefault();
    engine.director.deleteKeyframe(timeline.getSelectedKeyframeId()!);
  } else if (e.key === ' ') {
    e.preventDefault();
    if (engine.director.getMode() === 'live-cue') {
      engine.director.nextCue();
    } else {
      togglePlay();
    }
  } else if (e.key === ']') {
    engine.setShowClockEnabled(false);
    engine.stepScene(1);
  } else if (e.key === '[') {
    engine.setShowClockEnabled(false);
    engine.stepScene(-1);
  } else if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1;
    engine.director.triggerCue(idx);
  }
});

// Expose runtime API for scripting & automated verification
(window as unknown as Record<string, unknown>).__JAZZ_VIZ__ = {
  engine,
  displayCanvas: engine.displayCanvas,
  loadShow: loadShowFromUrl,
  runSelfTest: () => engine.runSelfTest(),
  setScene: (id: string) => engine.setScene(id),
  setFixedSize: (w: number, h: number, dpr = 1) => engine.setFixedSize(w, h, dpr),
  stepOfflineFrame: (timeSec: number, dt: number, freqDb: Float32Array, timeSamples: Float32Array, sampleRate = 44100) =>
    engine.stepOfflineFrame(timeSec, dt, freqDb, timeSamples, sampleRate),
  setConcertMode: (on: boolean) => {
    hudHidden = on;
    hudEl.classList.toggle('hidden', on);
  },
  getSceneCount: () => engine.registry.count(),
};

if (!isOfflineRender) {
  engine.start();
}

// Pop-out stage projector listener (mirrors studio scene & params live)
if (isProjectorWindow && stageChannel) {
  stageChannel.addEventListener('message', (ev) => {
    const msg = ev.data as { kind?: string; payload?: Record<string, unknown> };
    if (msg?.kind === 'scene' && typeof msg.payload?.sceneId === 'string') {
      engine.setScene(msg.payload.sceneId, { type: 'shape-morph', duration: 1.25 }, false);
    } else if (msg?.kind === 'params' && msg.payload) {
      engine.setParams(msg.payload as Partial<SceneParams>);
    }
  });
}

// Apply initial scene default params now that engine is initialized
if (activeInit?.meta.defaultParams) {
  engine.setParams(activeInit.meta.defaultParams);
  paramPanel.sync(engine.getParams());
}

// Optional automated self-test overlay triggered via ?selftest=1
if (paramsUrl.get('selftest') === '1') {
  const banner = document.createElement('pre');
  banner.id = 'selftest-result';
  banner.style.cssText = 'position:fixed;inset:76px 24px 24px 24px;z-index:99;overflow:auto;padding:18px;border-radius:14px;background:rgba(6,8,14,0.94);border:1px solid #f5b951;color:#eceff4;font:12px/1.5 "JetBrains Mono",monospace;user-select:text;';
  banner.textContent = `Running self-test across all ${engine.registry.count()} scenes…`;
  appEl.appendChild(banner);
  window.setTimeout(async () => {
    const res = await engine.runSelfTest();
    banner.textContent = JSON.stringify(res, null, 2);
  }, 350);
}

// Load bundled show if requested by URL param
const showParam = paramsUrl.get('show');
const audioParam = paramsUrl.get('audio');
if (showParam) {
  void loadShowFromUrl(showParam);
} else {
  if (audioParam) {
    void attachAudioUrl(audioParam);
  }
  if (!paramsUrl.get('scene') && paramsUrl.get('selftest') !== '1') {
    void loadShowFromUrl('/shows/art-deco-gala.show.json').then(() => {
      engine.setShowClockEnabled(false);
    });
  }
}
