import {
  PALETTES,
  PALETTE_LIST,
  PARAM_RANGES,
  type CueTransition,
  type DirectorMode,
  type EasingType,
  type Keyframe,
  type NumericSceneParams,
  type SceneDefinition,
  type ShowTrack,
  type TransitionType,
} from '../../lib';

export interface TimelineCallbacks {
  onModeChange: (mode: DirectorMode) => void;
  onTriggerCue: (index: number) => void;
  onNextCue: () => void;
  onPrevCue: () => void;
  onLoadPreset: (url: string) => void;
  onAddCue: () => void;
  onImportJson: (jsonText: string) => void;
  onExportJson: () => void;
  onToggleRecord: () => void;
  onSeek: (timeSec: number) => void;
  onStampSnapshot: () => void;
  onQuantize: () => void;
  onUpdateKeyframe: (id: string, patch: Partial<Omit<Keyframe, 'id'>>) => void;
  onDeleteKeyframe: (id: string) => void;
  onDuplicateKeyframe: (id: string, offsetSec: number) => void;
  onClearKeyframes: () => void;
  onTestClick: (x: number, y: number) => void;
  getScenes: () => SceneDefinition[];
  getActiveScene: () => SceneDefinition | null;
}

const EASING_OPTS: EasingType[] = ['linear', 'easeInQuad', 'easeOutQuad', 'easeInOutCubic', 'sinePulse'];
const TRANSITION_OPTS: TransitionType[] = [
  'shape-morph', 'deco-fan-unfold', 'diamond-tile-morph', 'kaleido-shard-morph',
  'chevron-louver-wipe', 'ziggurat-iris', 'ribbon-weave-morph',
  'follow-zoom', 'door-slide', 'water-morph', 'pan-dolly', 'curtain-iris',
  'crossfade', 'zoom-blend', 'iris-wipe', 'flash-cut', 'dissolve-black',
];
const DECO_FRAME_OPTS = ['none', 'proscenium', 'chrysler-arch', 'ziggurat-corner', 'marquee-double', 'diamond-keyline'];
const DECO_MOTIF_OPTS = ['none', 'sunburst-rays', 'fan-scales', 'chevron-weave', 'diamond-lattice', 'compass-halo'];
const FOCUS_OPTS = ['full', 'bass', 'lowMid', 'mid', 'highMid', 'treble', 'beat'];

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function fmtExact(sec: number): string {
  return `${Math.max(0, sec).toFixed(2)}s`;
}

export class TimelinePanel {
  public readonly el: HTMLElement;
  private titleEl: HTMLElement;
  private timeEl: HTMLElement;
  private modeSyncedBtn: HTMLButtonElement;
  private modeLiveBtn: HTMLButtonElement;
  private recBtn: HTMLButtonElement;
  private expandBtn: HTMLButtonElement;
  private liveControlsEl: HTMLElement;
  private rulerEl: HTMLElement;
  private rulerLabelsEl: HTMLElement;
  private lanesWrap: HTMLElement;
  private cueTrackEl: HTMLElement;
  private compactStripEl: HTMLElement;
  private laneSceneEl: HTMLElement;
  private laneParamEl: HTMLElement;
  private laneParamSvg: SVGSVGElement;
  private laneColorEl: HTMLElement;
  private laneClickEl: HTMLElement;
  private inspectorEl: HTMLElement;
  private playheadEls: HTMLElement[] = [];
  private cueEls: HTMLElement[] = [];
  private totalDuration = 1;
  private currentTime = 0;
  private keyframes: Keyframe[] = [];
  private selectedKfId: string | null = null;
  private expanded = false;
  private recording = false;
  private draggingKf: { id: string; rect: DOMRect } | null = null;
  private scrubbing = false;
  private scrubRect: DOMRect | null = null;
  private cb: TimelineCallbacks;

  constructor(cb: TimelineCallbacks) {
    this.cb = cb;
    this.el = document.createElement('section');
    this.el.className = 'timeline-dock glass-panel';
    this.el.innerHTML = `
      <div class="timeline-toolbar">
        <span class="timeline-title" data-role="title">No Show Loaded</span>
        <div class="source-tabs">
          <button class="btn active" data-mode="synced">Synced</button>
          <button class="btn" data-mode="live-cue">Live Cues</button>
        </div>
        <div style="display:none;gap:4px;align-items:center" data-role="live-ctrls">
          <button class="btn outline" data-role="prev">Prev</button>
          <button class="btn primary" data-role="next">Next (Space)</button>
        </div>
        <button class="btn rec-btn" data-role="rec" title="Record live sliders, colors & stage clicks (R)">● REC</button>
        <button class="btn outline" data-role="stamp" title="Stamp snapshot keyframe at playhead (K)">+ Key</button>
        <button class="btn outline" data-role="snap" title="Snap keyframes to BPM beat grid">Snap ♪</button>
        <button class="btn outline" data-role="expand" title="Expand multi-lane keyframe editor">Keys (0) ▴</button>
        <div class="topbar-spacer"></div>
        <span class="time-readout" data-role="time">0:00 / 0:00</span>
        <select class="select" style="max-width:155px" data-role="preset-select">
          <option value="/shows/christmas-holiday-reel.show.json">Christmas Holiday Reel (4:04)</option>
          <option value="/shows/groovin-hard.show.json">Groovin' Hard · 65-Scene (5s)</option>
          <option value="/shows/visual-music-masters.show.json">Visual Music Masters (9)</option>
          <option value="/shows/mclaren-visual-music.show.json">Norman McLaren (6)</option>
          <option value="/shows/math-pbr-gauntlet.show.json">Math, PBR & Gauntlet (8)</option>
          <option value="/shows/art-deco-gala.show.json">Art Deco Gala (8)</option>
          <option value="/shows/americana-jazz-blueprints.show.json">Americana & Blueprints (8)</option>
          <option value="/shows/midnight-transit-story.show.json">Transit Story (6)</option>
          <option value="/shows/koi-to-sushi-odyssey.show.json">Koi → Sushi (5)</option>
          <option value="/shows/escher-impossible-suite.show.json">Escher Suite (7)</option>
          <option value="/shows/midnight-quartet.show.json">Midnight Quartet (8)</option>
          <option value="/shows/cosmic-big-band.show.json">Cosmic Big Band (10)</option>
        </select>
        <button class="btn outline" data-role="add">+ Cue</button>
        <button class="btn outline" data-role="clear-keys" title="Clear all keyframes">Clear</button>
        <button class="btn outline" data-role="export">Export</button>
      </div>

      <div class="timeline-ruler-row">
        <span class="lane-label-spacer"></span>
        <div class="time-ruler" data-role="ruler">
          <div class="ruler-labels" data-role="ruler-labels"></div>
          <div class="playhead ruler-head" data-role="ph-ruler" style="left:0%"></div>
        </div>
      </div>

      <div class="timeline-compact-wrap" data-role="compact-wrap">
        <div class="cue-track" data-role="track">
          <div class="playhead" data-role="ph-compact" style="left:0%"></div>
        </div>
        <div class="kf-compact-strip" data-role="compact-strip">
          <div class="playhead" data-role="ph-strip" style="left:0%"></div>
        </div>
      </div>

      <div class="kf-lanes-wrap" data-role="lanes-wrap" style="display:none">
        <div class="kf-lane-row">
          <span class="lane-label">Cues / Scenes</span>
          <div class="kf-lane lane-scene" data-role="lane-scene">
            <div class="playhead" data-role="ph-l1" style="left:0%"></div>
          </div>
        </div>
        <div class="kf-lane-row">
          <span class="lane-label">Sliders</span>
          <div class="kf-lane lane-param" data-role="lane-param">
            <svg class="kf-curve-svg" data-role="param-svg" preserveAspectRatio="none" viewBox="0 0 1000 100"></svg>
            <div class="playhead" data-role="ph-l2" style="left:0%"></div>
          </div>
        </div>
        <div class="kf-lane-row">
          <span class="lane-label">Colors / Deco</span>
          <div class="kf-lane lane-color" data-role="lane-color">
            <div class="playhead" data-role="ph-l3" style="left:0%"></div>
          </div>
        </div>
        <div class="kf-lane-row">
          <span class="lane-label">Stage Clicks</span>
          <div class="kf-lane lane-click" data-role="lane-click">
            <div class="playhead" data-role="ph-l4" style="left:0%"></div>
          </div>
        </div>
      </div>

      <div class="kf-inspector" data-role="inspector" style="display:none"></div>
    `;

    this.titleEl = this.el.querySelector('[data-role="title"]')!;
    this.timeEl = this.el.querySelector('[data-role="time"]')!;
    this.modeSyncedBtn = this.el.querySelector('[data-mode="synced"]')!;
    this.modeLiveBtn = this.el.querySelector('[data-mode="live-cue"]')!;
    this.recBtn = this.el.querySelector('[data-role="rec"]')!;
    this.expandBtn = this.el.querySelector('[data-role="expand"]')!;
    this.liveControlsEl = this.el.querySelector('[data-role="live-ctrls"]')!;
    this.rulerEl = this.el.querySelector('[data-role="ruler"]')!;
    this.rulerLabelsEl = this.el.querySelector('[data-role="ruler-labels"]')!;
    this.lanesWrap = this.el.querySelector('[data-role="lanes-wrap"]')!;
    this.cueTrackEl = this.el.querySelector('[data-role="track"]')!;
    this.compactStripEl = this.el.querySelector('[data-role="compact-strip"]')!;
    this.laneSceneEl = this.el.querySelector('[data-role="lane-scene"]')!;
    this.laneParamEl = this.el.querySelector('[data-role="lane-param"]')!;
    this.laneParamSvg = this.el.querySelector('[data-role="param-svg"]')!;
    this.laneColorEl = this.el.querySelector('[data-role="lane-color"]')!;
    this.laneClickEl = this.el.querySelector('[data-role="lane-click"]')!;
    this.inspectorEl = this.el.querySelector('[data-role="inspector"]')!;

    this.playheadEls = Array.from(this.el.querySelectorAll('.playhead'));

    this.modeSyncedBtn.addEventListener('click', () => this.setModeUI('synced', true));
    this.modeLiveBtn.addEventListener('click', () => this.setModeUI('live-cue', true));
    this.el.querySelector('[data-role="prev"]')!.addEventListener('click', cb.onPrevCue);
    this.el.querySelector('[data-role="next"]')!.addEventListener('click', cb.onNextCue);
    this.recBtn.addEventListener('click', cb.onToggleRecord);
    this.el.querySelector('[data-role="stamp"]')!.addEventListener('click', cb.onStampSnapshot);
    this.el.querySelector('[data-role="snap"]')!.addEventListener('click', cb.onQuantize);
    this.expandBtn.addEventListener('click', () => this.setExpanded(!this.expanded));

    const presetSelect = this.el.querySelector<HTMLSelectElement>('[data-role="preset-select"]')!;
    presetSelect.addEventListener('change', () => cb.onLoadPreset(presetSelect.value));
    this.el.querySelector('[data-role="add"]')!.addEventListener('click', cb.onAddCue);
    this.el.querySelector('[data-role="clear-keys"]')!.addEventListener('click', () => {
      if (this.keyframes.length === 0) return;
      this.selectedKfId = null;
      cb.onClearKeyframes();
      this.renderInspector();
    });
    this.el.querySelector('[data-role="export"]')!.addEventListener('click', cb.onExportJson);

    // Scrubbing on ruler and compact strip background
    const startScrub = (el: HTMLElement) => (e: PointerEvent) => {
      if ((e.target as HTMLElement).classList.contains('kf-marker')) return;
      this.scrubbing = true;
      this.scrubRect = el.getBoundingClientRect();
      this.emitScrubAt(e.clientX);
    };
    this.rulerEl.addEventListener('pointerdown', startScrub(this.rulerEl));
    this.compactStripEl.addEventListener('pointerdown', startScrub(this.compactStripEl));
    [this.laneSceneEl, this.laneParamEl, this.laneColorEl, this.laneClickEl].forEach((lane) => {
      lane.addEventListener('pointerdown', startScrub(lane));
    });

    window.addEventListener('pointermove', this.handleWindowMove);
    window.addEventListener('pointerup', this.handleWindowUp);
  }

  private emitScrubAt(clientX: number): void {
    if (!this.scrubRect) return;
    const u = Math.max(0, Math.min(1, (clientX - this.scrubRect.left) / Math.max(1, this.scrubRect.width)));
    const sec = u * this.totalDuration;
    this.cb.onSeek(sec);
  }

  private handleWindowMove = (e: PointerEvent): void => {
    if (this.draggingKf) {
      const u = Math.max(0, Math.min(1, (e.clientX - this.draggingKf.rect.left) / Math.max(1, this.draggingKf.rect.width)));
      const newTime = Math.round(u * this.totalDuration * 100) / 100;
      this.cb.onUpdateKeyframe(this.draggingKf.id, { time: newTime });
      return;
    }
    if (this.scrubbing) {
      this.emitScrubAt(e.clientX);
    }
  };

  private handleWindowUp = (): void => {
    this.draggingKf = null;
    this.scrubbing = false;
    this.scrubRect = null;
  };

  public setRecording(on: boolean): void {
    this.recording = on;
    this.recBtn.classList.toggle('is-recording', on);
    this.recBtn.textContent = on ? '■ STOP' : '● REC';
    this.el.classList.toggle('is-recording', on);
    if (on && !this.expanded) {
      this.setExpanded(true);
    }
  }

  public isRecording(): boolean {
    return this.recording;
  }

  public setExpanded(expanded: boolean): void {
    this.expanded = expanded;
    this.el.classList.toggle('expanded', expanded);
    document.getElementById('app')?.classList.toggle('timeline-expanded', expanded);
    const compactWrap = this.el.querySelector<HTMLElement>('[data-role="compact-wrap"]')!;
    compactWrap.style.display = expanded ? 'none' : 'flex';
    this.lanesWrap.style.display = expanded ? 'flex' : 'none';
    this.updateExpandLabel();
    this.renderInspector();
  }

  private updateExpandLabel(): void {
    this.expandBtn.textContent = `Keys (${this.keyframes.length}) ${this.expanded ? '▾' : '▴'}`;
  }

  public getSelectedKeyframeId(): string | null {
    return this.selectedKfId;
  }

  public setPresetValue(url: string): void {
    const sel = this.el.querySelector<HTMLSelectElement>('[data-role="preset-select"]');
    if (!sel) return;
    if (Array.from(sel.options).some((o) => o.value === url)) {
      sel.value = url;
    }
  }

  public setModeUI(mode: DirectorMode, notify = false): void {
    this.modeSyncedBtn.classList.toggle('active', mode === 'synced');
    this.modeLiveBtn.classList.toggle('active', mode === 'live-cue');
    this.liveControlsEl.style.display = mode === 'live-cue' ? 'inline-flex' : 'none';
    if (notify) this.cb.onModeChange(mode);
  }

  public renderTrack(track: ShowTrack | null, activeIndex = -1): void {
    this.cueEls.forEach((n) => n.remove());
    this.cueEls = [];
    this.laneSceneEl.querySelectorAll('.cue-mini-block').forEach((n) => n.remove());

    if (!track) {
      this.titleEl.textContent = 'No Show Loaded';
      this.totalDuration = 1;
      this.renderRuler();
      return;
    }

    this.titleEl.textContent = track.meta.title;
    const lastCueEnd = track.cues.length > 0 ? track.cues[track.cues.length - 1].endTime : 180;
    const dur = Math.max(1, track.meta.duration || lastCueEnd);
    this.totalDuration = dur;
    this.renderRuler();

    track.cues.forEach((cue, i) => {
      const span = Math.max(0.5, cue.endTime - cue.startTime);
      const leftPct = (cue.startTime / dur) * 100;
      const pct = (span / dur) * 100;
      const pal = PALETTES[cue.params.palette || track.meta.globalPalette || 'midnight-jazz'] ?? PALETTES['midnight-jazz'];

      const block = document.createElement('div');
      block.className = `cue-block ${i === activeIndex ? 'active' : ''}`;
      block.style.width = `${pct}%`;
      block.style.background = `linear-gradient(135deg, ${pal.primary}55, ${pal.secondary}44)`;
      block.title = `${cue.name} (${fmtTime(cue.startTime)}–${fmtTime(cue.endTime)}) · ${cue.sceneId}`;
      block.innerHTML = `
        <span class="cue-block-name">${i + 1}. ${cue.name}</span>
        <span class="cue-block-scene">${cue.sceneId}</span>
      `;
      block.addEventListener('click', () => this.cb.onTriggerCue(i));
      this.cueTrackEl.appendChild(block);
      this.cueEls.push(block);

      const mini = document.createElement('div');
      mini.className = `cue-mini-block ${i === activeIndex ? 'active' : ''}`;
      mini.style.left = `${leftPct}%`;
      mini.style.width = `${pct}%`;
      mini.style.background = `linear-gradient(135deg, ${pal.primary}44, ${pal.secondary}33)`;
      mini.title = `${cue.name} · ${cue.sceneId}`;
      mini.textContent = `${i + 1}. ${cue.name}`;
      mini.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onTriggerCue(i);
      });
      this.laneSceneEl.appendChild(mini);
    });

    if (track.keyframes) {
      this.renderKeyframes(track.keyframes);
    }
  }

  private renderRuler(): void {
    this.rulerLabelsEl.innerHTML = '';
    const dur = Math.max(1, this.totalDuration);
    const step = dur <= 45 ? 5 : dur <= 120 ? 15 : 30;
    for (let t = 0; t <= dur; t += step) {
      const pct = (t / dur) * 100;
      const tick = document.createElement('span');
      tick.className = 'ruler-tick';
      tick.style.left = `${pct}%`;
      tick.textContent = fmtTime(t);
      this.rulerLabelsEl.appendChild(tick);
    }
  }

  public renderKeyframes(keyframes: Keyframe[]): void {
    this.keyframes = keyframes;
    if (this.selectedKfId && !keyframes.some((k) => k.id === this.selectedKfId)) {
      this.selectedKfId = null;
    }
    this.updateExpandLabel();

    // Clear existing markers
    [this.compactStripEl, this.laneSceneEl, this.laneParamEl, this.laneColorEl, this.laneClickEl].forEach((el) => {
      el.querySelectorAll('.kf-marker').forEach((m) => m.remove());
    });

    const dur = Math.max(1, this.totalDuration);

    for (const kf of keyframes) {
      const pct = Math.max(0, Math.min(100, (kf.time / dur) * 100));
      const tip = this.describeKeyframe(kf);

      // Compact diamond marker
      const cm = this.makeMarkerEl(kf, pct, tip, this.compactStripEl);
      this.compactStripEl.appendChild(cm);

      // Expanded lane marker
      const targetLane = kf.kind === 'scene'
        ? this.laneSceneEl
        : kf.kind === 'param'
          ? this.laneParamEl
          : kf.kind === 'click'
            ? this.laneClickEl
            : this.laneColorEl;
      const lm = this.makeMarkerEl(kf, pct, tip, targetLane);
      targetLane.appendChild(lm);
    }

    this.renderParamCurveSvg();
    this.renderInspector();
  }

  private describeKeyframe(kf: Keyframe): string {
    if (kf.kind === 'param') return `${fmtExact(kf.time)} · ${kf.target} = ${Number(kf.value).toFixed(2)}`;
    if (kf.kind === 'color') {
      return kf.target === 'palette'
        ? `${fmtExact(kf.time)} · Palette: ${String(kf.value)}`
        : `${fmtExact(kf.time)} · Custom 4-Color`;
    }
    if (kf.kind === 'toggle') return `${fmtExact(kf.time)} · ${kf.target} = ${String(kf.value)}`;
    if (kf.kind === 'scene') {
      const sv = kf.value as { sceneId: string };
      return `${fmtExact(kf.time)} · Scene → ${sv?.sceneId ?? '?'}`;
    }
    const cv = kf.value as { x: number; y: number };
    return `${fmtExact(kf.time)} · Click (${Math.round((cv?.x ?? 0.5) * 100)}%, ${Math.round((cv?.y ?? 0.5) * 100)}%)`;
  }

  private makeMarkerEl(kf: Keyframe, leftPct: number, title: string, lane: HTMLElement): HTMLElement {
    const m = document.createElement('button');
    m.type = 'button';
    m.className = `kf-marker kf-${kf.kind} ${kf.id === this.selectedKfId ? 'selected' : ''}`;
    m.style.left = `${leftPct}%`;
    m.title = `${title} (drag to move · double-click to delete)`;

    if (kf.kind === 'color') {
      if (kf.target === 'palette' && typeof kf.value === 'string') {
        const p = PALETTES[kf.value];
        if (p) m.style.background = p.primary;
      } else if (Array.isArray(kf.value) && kf.value.length === 4) {
        m.style.background = kf.value[1];
      }
    }

    m.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.selectedKfId = kf.id;
      this.draggingKf = { id: kf.id, rect: lane.getBoundingClientRect() };
      this.el.querySelectorAll('.kf-marker').forEach((node) => node.classList.remove('selected'));
      m.classList.add('selected');
      this.renderParamCurveSvg();
      this.renderInspector();
    });
    m.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (this.selectedKfId === kf.id) this.selectedKfId = null;
      this.cb.onDeleteKeyframe(kf.id);
    });
    return m;
  }

  private getRangeForTarget(target: string): { min: number; max: number; step: number } {
    if (target in PARAM_RANGES) {
      const cfg = PARAM_RANGES[target as keyof NumericSceneParams];
      return { min: cfg.min, max: cfg.max, step: cfg.step };
    }
    if (target === 'decoAccent') return { min: 0, max: 1, step: 0.01 };
    if (target === 'decoLineWeight') return { min: 0.5, max: 3, step: 0.05 };
    if (target.startsWith('custom.')) {
      const key = target.slice(7);
      const def = this.cb.getActiveScene()?.meta.customParams?.find((p) => p.key === key && p.type === 'range');
      if (def && def.type === 'range') {
        return { min: def.min, max: def.max, step: def.step };
      }
    }
    return { min: 0, max: 2, step: 0.01 };
  }

  private renderParamCurveSvg(): void {
    const selected = this.keyframes.find((k) => k.id === this.selectedKfId && k.kind === 'param');
    const paramKfs = this.keyframes.filter((k) => k.kind === 'param');
    const target = selected?.target ?? paramKfs[0]?.target;
    if (!target) {
      this.laneParamSvg.innerHTML = '';
      return;
    }

    const series = paramKfs.filter((k) => k.target === target).sort((a, b) => a.time - b.time);
    if (series.length < 2) {
      this.laneParamSvg.innerHTML = '';
      return;
    }

    const range = this.getRangeForTarget(target);
    const span = Math.max(0.001, range.max - range.min);
    const dur = Math.max(1, this.totalDuration);

    const pts = series.map((k) => {
      const x = Math.max(0, Math.min(1000, (k.time / dur) * 1000));
      const y = 88 - Math.max(0, Math.min(1, (Number(k.value) - range.min) / span)) * 76;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    this.laneParamSvg.innerHTML = `
      <polyline points="${pts.join(' ')}" fill="none" stroke="rgba(245,185,81,0.78)" stroke-width="2.2" vector-effect="non-scaling-stroke" />
    `;
  }

  private renderInspector(): void {
    if (!this.expanded && !this.selectedKfId) {
      this.inspectorEl.style.display = 'none';
      return;
    }
    const kf = this.keyframes.find((k) => k.id === this.selectedKfId);
    if (!kf) {
      this.inspectorEl.style.display = this.expanded ? 'flex' : 'none';
      this.inspectorEl.innerHTML = `<span class="kf-insp-empty">Click any keyframe diamond to edit time, value & easing · Drag horizontally to re-time · Press <strong>R</strong> to live-record sliders, colors & stage clicks</span>`;
      return;
    }

    this.inspectorEl.style.display = 'flex';
    this.inspectorEl.innerHTML = '';

    const badge = document.createElement('span');
    badge.className = `pill kf-badge-${kf.kind}`;
    badge.textContent = `${kf.kind.toUpperCase()} · ${kf.target}`;
    this.inspectorEl.appendChild(badge);

    // Time input
    const timeWrap = document.createElement('label');
    timeWrap.className = 'kf-insp-field';
    timeWrap.innerHTML = `<span>Time</span>`;
    const timeIn = document.createElement('input');
    timeIn.type = 'number';
    timeIn.step = '0.05';
    timeIn.min = '0';
    timeIn.max = String(this.totalDuration);
    timeIn.value = String(Number(kf.time.toFixed(2)));
    timeIn.className = 'kf-insp-input';
    timeIn.addEventListener('change', () => {
      this.cb.onUpdateKeyframe(kf.id, { time: Math.max(0, parseFloat(timeIn.value) || 0) });
    });
    timeWrap.appendChild(timeIn);
    this.inspectorEl.appendChild(timeWrap);

    // Value editor by kind
    if (kf.kind === 'param') {
      const r = this.getRangeForTarget(kf.target);
      const wrap = document.createElement('div');
      wrap.className = 'kf-insp-field';
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = String(r.min);
      slider.max = String(r.max);
      slider.step = String(r.step);
      slider.value = String(Number(kf.value));
      slider.style.width = '110px';
      slider.style.accentColor = '#f5b951';
      const num = document.createElement('input');
      num.type = 'number';
      num.step = String(r.step);
      num.value = String(Number(kf.value));
      num.className = 'kf-insp-input';
      num.style.width = '64px';
      slider.addEventListener('input', () => {
        const v = parseFloat(slider.value);
        num.value = String(v);
        this.cb.onUpdateKeyframe(kf.id, { value: v });
      });
      num.addEventListener('change', () => {
        const v = Math.max(r.min, Math.min(r.max, parseFloat(num.value) || 0));
        slider.value = String(v);
        this.cb.onUpdateKeyframe(kf.id, { value: v });
      });
      wrap.append(slider, num);
      this.inspectorEl.appendChild(wrap);

      const easeSel = document.createElement('select');
      easeSel.className = 'select';
      for (const e of EASING_OPTS) {
        const opt = document.createElement('option');
        opt.value = e;
        opt.textContent = e;
        if ((kf.easing ?? 'easeInOutCubic') === e) opt.selected = true;
        easeSel.appendChild(opt);
      }
      easeSel.addEventListener('change', () => {
        this.cb.onUpdateKeyframe(kf.id, { easing: easeSel.value as EasingType });
      });
      this.inspectorEl.appendChild(easeSel);
    } else if (kf.kind === 'color') {
      if (kf.target === 'palette') {
        const sel = document.createElement('select');
        sel.className = 'select';
        for (const p of PALETTE_LIST) {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = p.name;
          if (kf.value === p.id) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => this.cb.onUpdateKeyframe(kf.id, { value: sel.value }));
        this.inspectorEl.appendChild(sel);
      } else if (Array.isArray(kf.value) && kf.value.length === 4) {
        const colors = [...kf.value] as [string, string, string, string];
        ['BG', 'P', 'S', 'A'].forEach((lbl, idx) => {
          const pick = document.createElement('input');
          pick.type = 'color';
          pick.value = colors[idx];
          pick.title = lbl;
          pick.className = 'kf-color-dot';
          pick.addEventListener('input', () => {
            colors[idx] = pick.value;
            this.cb.onUpdateKeyframe(kf.id, { value: [...colors] as [string, string, string, string] });
          });
          this.inspectorEl.appendChild(pick);
        });
      }
    } else if (kf.kind === 'toggle') {
      if (typeof kf.value === 'boolean') {
        const cbEl = document.createElement('input');
        cbEl.type = 'checkbox';
        cbEl.checked = kf.value;
        cbEl.addEventListener('change', () => this.cb.onUpdateKeyframe(kf.id, { value: cbEl.checked }));
        this.inspectorEl.appendChild(cbEl);
      } else {
        const opts = kf.target === 'decoFrame'
          ? DECO_FRAME_OPTS
          : kf.target === 'decoMotif'
            ? DECO_MOTIF_OPTS
            : kf.target === 'audioFocus'
              ? FOCUS_OPTS
              : [String(kf.value)];
        const sel = document.createElement('select');
        sel.className = 'select';
        for (const o of opts) {
          const opt = document.createElement('option');
          opt.value = o;
          opt.textContent = o;
          if (String(kf.value) === o) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener('change', () => this.cb.onUpdateKeyframe(kf.id, { value: sel.value }));
        this.inspectorEl.appendChild(sel);
      }
    } else if (kf.kind === 'scene') {
      const sv = (kf.value as { sceneId: string; transition?: CueTransition }) || { sceneId: 'deco-chrysler-spire' };
      const sceneSel = document.createElement('select');
      sceneSel.className = 'select';
      sceneSel.style.maxWidth = '155px';
      for (const s of this.cb.getScenes()) {
        const opt = document.createElement('option');
        opt.value = s.meta.id;
        opt.textContent = s.meta.name;
        if (s.meta.id === sv.sceneId) opt.selected = true;
        sceneSel.appendChild(opt);
      }
      const trSel = document.createElement('select');
      trSel.className = 'select';
      trSel.style.maxWidth = '135px';
      for (const tr of TRANSITION_OPTS) {
        const opt = document.createElement('option');
        opt.value = tr;
        opt.textContent = tr;
        if ((sv.transition?.type ?? 'shape-morph') === tr) opt.selected = true;
        trSel.appendChild(opt);
      }
      const commit = () => {
        this.cb.onUpdateKeyframe(kf.id, {
          value: { sceneId: sceneSel.value, transition: { type: trSel.value as TransitionType, duration: 1.45 } },
        });
      };
      sceneSel.addEventListener('change', commit);
      trSel.addEventListener('change', commit);
      this.inspectorEl.append(sceneSel, trSel);
    } else if (kf.kind === 'click') {
      const cv = (kf.value as { x: number; y: number }) || { x: 0.5, y: 0.5 };
      const xin = document.createElement('input');
      xin.type = 'number'; xin.step = '0.01'; xin.min = '0'; xin.max = '1'; xin.value = cv.x.toFixed(2);
      xin.className = 'kf-insp-input'; xin.style.width = '56px';
      const yin = document.createElement('input');
      yin.type = 'number'; yin.step = '0.01'; yin.min = '0'; yin.max = '1'; yin.value = cv.y.toFixed(2);
      yin.className = 'kf-insp-input'; yin.style.width = '56px';
      const save = () => this.cb.onUpdateKeyframe(kf.id, { value: { x: parseFloat(xin.value) || 0.5, y: parseFloat(yin.value) || 0.5 } });
      xin.addEventListener('change', save);
      yin.addEventListener('change', save);
      const fireBtn = document.createElement('button');
      fireBtn.className = 'btn outline';
      fireBtn.textContent = 'Test Click';
      fireBtn.style.padding = '3px 8px';
      fireBtn.addEventListener('click', () => this.cb.onTestClick(parseFloat(xin.value) || 0.5, parseFloat(yin.value) || 0.5));
      this.inspectorEl.append(document.createTextNode('X:'), xin, document.createTextNode('Y:'), yin, fireBtn);
    }

    const spacer = document.createElement('div');
    spacer.className = 'topbar-spacer';
    this.inspectorEl.appendChild(spacer);

    const jumpBtn = document.createElement('button');
    jumpBtn.className = 'btn outline';
    jumpBtn.textContent = 'Jump';
    jumpBtn.style.padding = '3px 8px';
    jumpBtn.addEventListener('click', () => this.cb.onSeek(kf.time));

    const dupBtn = document.createElement('button');
    dupBtn.className = 'btn outline';
    dupBtn.textContent = '+2s Dup';
    dupBtn.style.padding = '3px 8px';
    dupBtn.addEventListener('click', () => this.cb.onDuplicateKeyframe(kf.id, 2));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn danger';
    delBtn.textContent = 'Delete';
    delBtn.style.padding = '3px 8px';
    delBtn.addEventListener('click', () => {
      this.selectedKfId = null;
      this.cb.onDeleteKeyframe(kf.id);
    });

    this.inspectorEl.append(jumpBtn, dupBtn, delBtn);
  }

  public updateProgress(timeSec: number, activeIndex: number): void {
    this.currentTime = timeSec;
    const pct = Math.max(0, Math.min(100, (timeSec / this.totalDuration) * 100));
    this.playheadEls.forEach((ph) => {
      ph.style.left = `${pct}%`;
    });
    this.timeEl.textContent = `${fmtTime(timeSec)} / ${fmtTime(this.totalDuration)}`;
    this.cueEls.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
    this.laneSceneEl.querySelectorAll('.cue-mini-block').forEach((el, i) => el.classList.toggle('active', i === activeIndex));
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }
}
