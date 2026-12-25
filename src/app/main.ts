import './styles.css';
import {
  ALL_SCENES,
  VisualizerEngine,
  type JazzGrooveId,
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
hintEl.textContent = 'Concert Mode · Press H to show controls · Space: Play/Next Cue · [ / ]: Step Scene';
appEl.appendChild(hintEl);

const audioEl = document.createElement('audio');
audioEl.crossOrigin = 'anonymous';
audioEl.style.display = 'none';
appEl.appendChild(audioEl);

const paramsUrl = new URLSearchParams(window.location.search);
const initialSceneId = paramsUrl.get('scene') || 'deco-chrysler-spire';
let sourceMode: 'demo' | 'file' | 'mic' = 'demo';
let isPlaying = false;
let hudHidden = paramsUrl.get('concert') === '1';

const showHint = () => {
  hintEl.classList.add('show');
  window.setTimeout(() => hintEl.classList.remove('show'), 2600);
};

let paramPanel: ParamPanel;
let browser: SceneBrowser;
let topBar: TopBar;
let timeline: TimelinePanel;
let engine: VisualizerEngine;

engine = new VisualizerEngine(stageEl, {
  scenes: ALL_SCENES,
  initialSceneId,
  onSceneChange: (scene) => {
    topBar?.setScene(scene);
    browser?.setActiveScene(scene.meta.id);
    if (scene.meta.defaultParams && (!engine || !engine.director.getTrack())) {
      engine?.setParams(scene.meta.defaultParams);
    }
    if (engine) paramPanel?.setScene(scene, engine.getParams());
  },
  onStats: ({ fps, audio }) => {
    topBar?.updateStats(fps, audio);
    paramPanel?.sync(engine.getParams());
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

const loadShowFromUrl = async (url: string) => {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const track = (await resp.json()) as ShowTrack;
    engine.director.loadTrack(track);
    engine.setShowClockEnabled(true);
    engine.setShowClockTime(0);
    if (sourceMode === 'demo') engine.demo.setCurrentTime(0);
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
    engine.setScene(cue.sceneId, transition ?? { type: 'crossfade', duration: 2.0 }, false);
    if (cue.params) engine.setParams(cue.params);
    paramPanel.sync(engine.getParams());
    timeline.updateProgress(cue.startTime, index);
  },
  onTimeUpdate: (t, idx) => {
    timeline.updateProgress(t, idx);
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
  onToggleConcert: () => {
    hudHidden = !hudHidden;
    hudEl.classList.toggle('hidden', hudHidden);
    if (hudHidden) showHint();
  },
  onToggleFullscreen: () => {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  },
});

browser = new SceneBrowser(
  engine.registry,
  (scene, transitionType) => {
    engine.setShowClockEnabled(false);
    engine.setScene(scene.meta.id, { type: transitionType, duration: transitionType === 'door-slide' || transitionType === 'pan-dolly' ? 1.8 : 1.45 }, true);
    paramPanel.setScene(scene, engine.getParams());
  },
  (transitionType) => {
    const list = engine.registry.list();
    const pick = list[Math.floor(Math.random() * list.length)];
    engine.setShowClockEnabled(false);
    engine.setScene(pick.meta.id, { type: transitionType, duration: 1.45 }, true);
    paramPanel.setScene(pick, engine.getParams());
  },
  (nextScene, transitionType) => {
    engine.setShowClockEnabled(false);
    engine.setScene(nextScene.meta.id, { type: transitionType, duration: 1.45 }, true);
    paramPanel.setScene(nextScene, engine.getParams());
  },
);

paramPanel = new ParamPanel(
  engine.getParams(),
  (patch) => {
    engine.setParams(patch);
    paramPanel.sync(engine.getParams());
  },
  (key, val) => {
    engine.setCustomParam(key, val);
  },
  () => {
    engine.resetSceneCustomParams();
    engine.setParams({ decoFrame: 'none', decoMotif: 'none', decoAccent: 0.6, decoLineWeight: 1.25 });
    const sc = engine.getActiveScene();
    if (sc?.meta.defaultParams) engine.setParams(sc.meta.defaultParams);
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
});

const aiModal = new AIDirectorModal(loadShowFromText);

hudEl.append(topBar.el, browser.el, paramPanel.el, timeline.el);
appEl.appendChild(aiModal.el);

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

// Global concert keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'h' || e.key === 'H') {
    hudHidden = !hudHidden;
    hudEl.classList.toggle('hidden', hudHidden);
    if (hudHidden) showHint();
  } else if (e.key === 'f' || e.key === 'F') {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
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
  loadShow: loadShowFromUrl,
  runSelfTest: () => engine.runSelfTest(),
  setScene: (id: string) => engine.setScene(id),
  setConcertMode: (on: boolean) => {
    hudHidden = on;
    hudEl.classList.toggle('hidden', on);
  },
  getSceneCount: () => engine.registry.count(),
};

engine.start();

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
if (showParam) {
  void loadShowFromUrl(showParam);
} else if (!paramsUrl.get('scene') && paramsUrl.get('selftest') !== '1') {
  void loadShowFromUrl('/shows/art-deco-gala.show.json').then(() => {
    engine.setShowClockEnabled(false);
  });
}
