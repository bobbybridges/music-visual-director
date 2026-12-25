import { PALETTES, type DirectorMode, type ShowTrack } from '../../lib';

export interface TimelineCallbacks {
  onModeChange: (mode: DirectorMode) => void;
  onTriggerCue: (index: number) => void;
  onNextCue: () => void;
  onPrevCue: () => void;
  onLoadPreset: (url: string) => void;
  onAddCue: () => void;
  onImportJson: (jsonText: string) => void;
  onExportJson: () => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class TimelinePanel {
  public readonly el: HTMLElement;
  private titleEl: HTMLElement;
  private trackEl: HTMLElement;
  private playheadEl: HTMLElement;
  private timeEl: HTMLElement;
  private modeSyncedBtn: HTMLButtonElement;
  private modeLiveBtn: HTMLButtonElement;
  private liveControlsEl: HTMLElement;
  private cueEls: HTMLElement[] = [];
  private totalDuration = 1;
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
          <button class="btn" data-mode="live-cue">Live Concert Cues</button>
        </div>
        <div style="display:none;gap:4px;align-items:center" data-role="live-ctrls">
          <button class="btn outline" data-role="prev">Prev Cue</button>
          <button class="btn primary" data-role="next">Next Cue (Space)</button>
        </div>
        <div class="topbar-spacer"></div>
        <span class="time-readout" data-role="time">0:00 / 0:00</span>
        <select class="select" style="max-width:165px" data-role="preset-select">
          <option value="/shows/art-deco-gala.show.json">Art Deco Gala (8 cues)</option>
          <option value="/shows/midnight-transit-story.show.json">Transit Story (6 cues)</option>
          <option value="/shows/koi-to-sushi-odyssey.show.json">Koi → Bears → Sushi (5)</option>
          <option value="/shows/escher-impossible-suite.show.json">Escher Suite (7 cues)</option>
          <option value="/shows/midnight-quartet.show.json">Midnight Quartet (8 cues)</option>
          <option value="/shows/cosmic-big-band.show.json">Cosmic Big Band (10 cues)</option>
        </select>
        <button class="btn outline" data-role="load-preset">Load</button>
        <button class="btn outline" data-role="add">+ Cue</button>
        <button class="btn outline" data-role="export">Export</button>
      </div>
      <div class="cue-track" data-role="track">
        <div class="playhead" data-role="playhead" style="left:0%"></div>
      </div>
    `;

    this.titleEl = this.el.querySelector('[data-role="title"]')!;
    this.trackEl = this.el.querySelector('[data-role="track"]')!;
    this.playheadEl = this.el.querySelector('[data-role="playhead"]')!;
    this.timeEl = this.el.querySelector('[data-role="time"]')!;
    this.modeSyncedBtn = this.el.querySelector('[data-mode="synced"]')!;
    this.modeLiveBtn = this.el.querySelector('[data-mode="live-cue"]')!;
    this.liveControlsEl = this.el.querySelector('[data-role="live-ctrls"]')!;

    this.modeSyncedBtn.addEventListener('click', () => this.setModeUI('synced', true));
    this.modeLiveBtn.addEventListener('click', () => this.setModeUI('live-cue', true));
    this.el.querySelector('[data-role="prev"]')!.addEventListener('click', cb.onPrevCue);
    this.el.querySelector('[data-role="next"]')!.addEventListener('click', cb.onNextCue);
    const presetSelect = this.el.querySelector<HTMLSelectElement>('[data-role="preset-select"]')!;
    this.el.querySelector('[data-role="load-preset"]')!.addEventListener('click', () => cb.onLoadPreset(presetSelect.value));
    presetSelect.addEventListener('change', () => cb.onLoadPreset(presetSelect.value));
    this.el.querySelector('[data-role="add"]')!.addEventListener('click', cb.onAddCue);
    this.el.querySelector('[data-role="export"]')!.addEventListener('click', cb.onExportJson);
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
    if (!track || track.cues.length === 0) {
      this.titleEl.textContent = 'No Show Loaded';
      this.totalDuration = 1;
      return;
    }
    this.titleEl.textContent = track.meta.title;
    const dur = Math.max(1, track.meta.duration || track.cues[track.cues.length - 1].endTime);
    this.totalDuration = dur;

    track.cues.forEach((cue, i) => {
      const span = Math.max(0.5, cue.endTime - cue.startTime);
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
      this.trackEl.appendChild(block);
      this.cueEls.push(block);
    });
  }

  public updateProgress(timeSec: number, activeIndex: number): void {
    const pct = Math.max(0, Math.min(100, (timeSec / this.totalDuration) * 100));
    this.playheadEl.style.left = `${pct}%`;
    this.timeEl.textContent = `${fmtTime(timeSec)} / ${fmtTime(this.totalDuration)}`;
    this.cueEls.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
  }
}
