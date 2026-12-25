import { JAZZ_GROOVES, type AudioFeatures, type JazzGrooveId, type SceneDefinition } from '../../lib';

export interface TopBarCallbacks {
  onTogglePlay: () => void;
  onSourceChange: (source: 'demo' | 'file' | 'mic') => void;
  onGrooveChange: (groove: JazzGrooveId) => void;
  onFileSelected: (file: File) => void;
  onMicToggle: () => void;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onToggleTimeline: () => void;
  onOpenAIDirector: () => void;
  onToggleConcert: () => void;
  onToggleFullscreen: () => void;
  onOpenProjector?: () => void;
}

export class TopBar {
  public readonly el: HTMLElement;
  private sceneNameEl: HTMLElement;
  private enginePillEl: HTMLElement;
  private playBtn: HTMLButtonElement;
  private fpsEl: HTMLElement;
  private beatDot: HTMLElement;
  private recChip: HTMLElement;
  private cueChips: { bass: HTMLElement; mid: HTMLElement; hi: HTMLElement; phrase: HTMLElement; bpm: HTMLElement };
  private meterBars: HTMLElement[] = [];
  private demoSelect: HTMLSelectElement;
  private fileInput: HTMLInputElement;
  private srcBtns: Record<'demo' | 'file' | 'mic', HTMLButtonElement>;

  constructor(cb: TopBarCallbacks) {
    this.el = document.createElement('header');
    this.el.className = 'topbar glass-panel';

    this.el.innerHTML = `
      <div class="brand">
        <span class="brand-mark">Nocturne Viz</span>
        <span class="brand-sub">182 Scenes</span>
      </div>
      <div class="sep"></div>
      <div class="scene-badge">
        <span class="scene-badge-name" data-role="scene-name">Loading…</span>
        <span class="pill" data-role="engine-pill">2D</span>
      </div>
      <div class="sep"></div>
      <div class="source-tabs">
        <button class="btn active" data-src="demo">Jazz Synth</button>
        <button class="btn" data-src="file">Audio File</button>
        <button class="btn" data-src="mic">Live Mic</button>
      </div>
      <select class="select" data-role="groove">
        ${JAZZ_GROOVES.map((g) => `<option value="${g.id}">${g.name} (${g.bpm})</option>`).join('')}
      </select>
      <input type="file" accept="audio/*" style="display:none" data-role="file" />
      <button class="btn primary" data-role="play">Play</button>
      <div class="meter-wrap" data-role="meter">
        ${Array.from({ length: 6 }, () => `<span class="meter-bar"></span>`).join('')}
      </div>
      <div class="cue-monitor" title="Live audio cue triggers">
        <span class="cue-chip" data-cue="bass">B</span>
        <span class="cue-chip" data-cue="mid">M</span>
        <span class="cue-chip" data-cue="hi">H</span>
        <span class="cue-chip" data-cue="phrase">P</span>
        <span class="cue-bpm" data-cue="bpm">82</span>
      </div>
      <div class="beat-dot" data-role="beat"></div>
      <span class="rec-chip" data-role="rec-chip" style="display:none">● REC</span>
      <span class="fps-chip" data-role="fps">60 FPS</span>
      <div class="topbar-spacer"></div>
      <button class="btn outline" data-role="left" title="Toggle Scene Browser">Scenes</button>
      <button class="btn outline" data-role="right" title="Toggle Parameters">Params</button>
      <button class="btn outline" data-role="timeline" title="Toggle Timeline">Timeline</button>
      <button class="btn outline" data-role="ai" title="Open AI Director">AI</button>
      <button class="btn outline" data-role="proj" title="Open synced zero-HUD projector window">Proj</button>
      <button class="btn outline" data-role="concert" title="Hide UI (H)">Stage (H)</button>
      <button class="btn outline" data-role="fs" title="Fullscreen (F)">⛶</button>
    `;

    this.sceneNameEl = this.el.querySelector('[data-role="scene-name"]')!;
    this.enginePillEl = this.el.querySelector('[data-role="engine-pill"]')!;
    this.playBtn = this.el.querySelector('[data-role="play"]')!;
    this.fpsEl = this.el.querySelector('[data-role="fps"]')!;
    this.beatDot = this.el.querySelector('[data-role="beat"]')!;
    this.recChip = this.el.querySelector('[data-role="rec-chip"]')!;
    this.cueChips = {
      bass: this.el.querySelector('[data-cue="bass"]')!,
      mid: this.el.querySelector('[data-cue="mid"]')!,
      hi: this.el.querySelector('[data-cue="hi"]')!,
      phrase: this.el.querySelector('[data-cue="phrase"]')!,
      bpm: this.el.querySelector('[data-cue="bpm"]')!,
    };
    this.demoSelect = this.el.querySelector('[data-role="groove"]')!;
    this.fileInput = this.el.querySelector('[data-role="file"]')!;
    this.meterBars = Array.from(this.el.querySelectorAll('.meter-bar'));
    this.srcBtns = {
      demo: this.el.querySelector('[data-src="demo"]')!,
      file: this.el.querySelector('[data-src="file"]')!,
      mic: this.el.querySelector('[data-src="mic"]')!,
    };

    this.srcBtns.demo.addEventListener('click', () => {
      this.setSourceActive('demo');
      this.demoSelect.style.display = 'inline-block';
      cb.onSourceChange('demo');
    });
    this.srcBtns.file.addEventListener('click', () => {
      this.setSourceActive('file');
      this.demoSelect.style.display = 'none';
      cb.onSourceChange('file');
      this.fileInput.click();
    });
    this.srcBtns.mic.addEventListener('click', () => {
      this.setSourceActive('mic');
      this.demoSelect.style.display = 'none';
      cb.onMicToggle();
    });
    this.demoSelect.addEventListener('change', () => {
      cb.onGrooveChange(this.demoSelect.value as JazzGrooveId);
    });
    this.fileInput.addEventListener('change', () => {
      const f = this.fileInput.files?.[0];
      if (f) cb.onFileSelected(f);
    });
    this.playBtn.addEventListener('click', cb.onTogglePlay);
    this.el.querySelector('[data-role="left"]')!.addEventListener('click', cb.onToggleLeft);
    this.el.querySelector('[data-role="right"]')!.addEventListener('click', cb.onToggleRight);
    this.el.querySelector('[data-role="timeline"]')!.addEventListener('click', cb.onToggleTimeline);
    this.el.querySelector('[data-role="ai"]')!.addEventListener('click', cb.onOpenAIDirector);
    this.el.querySelector('[data-role="proj"]')!.addEventListener('click', () => cb.onOpenProjector?.());
    this.el.querySelector('[data-role="concert"]')!.addEventListener('click', cb.onToggleConcert);
    this.el.querySelector('[data-role="fs"]')!.addEventListener('click', cb.onToggleFullscreen);
  }

  public setSourceActive(src: 'demo' | 'file' | 'mic'): void {
    (Object.keys(this.srcBtns) as Array<'demo' | 'file' | 'mic'>).forEach((k) => {
      this.srcBtns[k].classList.toggle('active', k === src);
    });
  }

  public setPlaying(playing: boolean): void {
    this.playBtn.textContent = playing ? 'Pause' : 'Play';
  }

  public setRecording(on: boolean): void {
    this.recChip.style.display = on ? 'inline-flex' : 'none';
  }

  public setScene(scene: SceneDefinition): void {
    this.sceneNameEl.textContent = scene.meta.name;
    this.enginePillEl.className = `pill engine-${scene.meta.engine}`;
    this.enginePillEl.textContent = scene.meta.engine === 'canvas2d' ? '2D' : scene.meta.engine === 'webgl2' ? 'GLSL' : '3D';
  }

  public updateStats(fps: number, audio: AudioFeatures): void {
    this.fpsEl.textContent = `${fps} FPS`;
    const bands = [audio.sub, audio.bass, audio.lowMid, audio.mid, audio.highMid, audio.treble];
    this.meterBars.forEach((bar, i) => {
      const h = Math.max(3, Math.round(3 + bands[i] * 19));
      bar.style.height = `${h}px`;
      bar.style.background = bands[i] > 0.7 ? '#fef3c7' : '#f5b951';
    });
    this.beatDot.classList.toggle('lit', audio.beatPulse > 0.65);
    this.cueChips.bass.classList.toggle('lit', audio.cues.bassPulse > 0.45);
    this.cueChips.mid.classList.toggle('lit', audio.cues.midPulse > 0.45);
    this.cueChips.hi.classList.toggle('lit', audio.cues.treblePulse > 0.45);
    this.cueChips.phrase.classList.toggle('lit', audio.cues.phrasePulse > 0.35);
    this.cueChips.bpm.textContent = `${audio.bpm}`;
  }
}
