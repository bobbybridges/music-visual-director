import {
  PALETTES,
  PALETTE_LIST,
  PARAM_RANGES,
  type AudioFocus,
  type CameraMotionMode,
  type CustomParamDef,
  type CustomParamValues,
  type DecoFrameStyle,
  type DecoMotifStyle,
  type NumericSceneParams,
  type SceneDefinition,
  type SceneParams,
  type SurfaceFinish,
} from '../../lib';

const SURFACE_FINISHES: Array<{ id: SurfaceFinish; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'archival-crisp', label: 'Crisp' },
  { id: 'plotter-paper', label: 'Plotter' },
  { id: 'film-celluloid', label: '35mm' },
  { id: 'winter-snowfall', label: 'Snow' },
  { id: 'holiday-garland', label: 'Garland' },
];

const CAMERA_MODES: Array<{ id: CameraMotionMode; label: string }> = [
  { id: 'off', label: 'Static' },
  { id: 'orbit', label: '3D Orbit' },
  { id: 'pan', label: '3D Pan' },
  { id: 'cinema', label: 'Cinema 3D' },
];

const DECO_FRAMES: Array<{ id: DecoFrameStyle; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'proscenium', label: 'Proscenium' },
  { id: 'chrysler-arch', label: 'Chrysler' },
  { id: 'ziggurat-corner', label: 'Ziggurat' },
  { id: 'marquee-double', label: 'Marquee' },
  { id: 'diamond-keyline', label: 'Keyline' },
];

const DECO_MOTIFS: Array<{ id: DecoMotifStyle; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'sunburst-rays', label: 'Sunburst' },
  { id: 'fan-scales', label: 'Fans' },
  { id: 'chevron-weave', label: 'Chevrons' },
  { id: 'diamond-lattice', label: 'Lattice' },
  { id: 'compass-halo', label: 'Compass' },
];

const FOCUS_OPTIONS: Array<{ id: AudioFocus; label: string }> = [
  { id: 'full', label: 'Full' },
  { id: 'bass', label: 'Bass' },
  { id: 'lowMid', label: 'LoMid' },
  { id: 'mid', label: 'Mid' },
  { id: 'highMid', label: 'HiMid' },
  { id: 'treble', label: 'High' },
  { id: 'beat', label: 'Beat' },
];

export class ParamPanel {
  public readonly el: HTMLElement;
  private onChange: (patch: Partial<SceneParams>) => void;
  private onCustomChange: (key: string, value: number | string | boolean) => void;
  private onResetAll: () => void;
  private onStampParamKey?: (target: string, value: number) => void;
  private onRollDice?: () => void;
  private sliders = new Map<keyof NumericSceneParams, { input: HTMLInputElement; val: HTMLElement }>();
  private paletteBtns = new Map<string, HTMLElement>();
  private focusBtns = new Map<AudioFocus, HTMLElement>();
  private decoFrameBtns = new Map<DecoFrameStyle, HTMLButtonElement>();
  private decoMotifBtns = new Map<DecoMotifStyle, HTMLButtonElement>();
  private finishBtns = new Map<SurfaceFinish, HTMLButtonElement>();
  private cameraBtns = new Map<CameraMotionMode, HTMLButtonElement>();
  private autoDiceBtn!: HTMLButtonElement;
  private diceBtn!: HTMLButtonElement;
  private dicePulseTimer: number | null = null;
  private decoAccentSlider!: { input: HTMLInputElement; val: HTMLElement };
  private decoLineSlider!: { input: HTMLInputElement; val: HTMLElement };
  private colorPickers: HTMLInputElement[] = [];
  private glbInput!: HTMLInputElement;
  private latestParams: SceneParams;

  private customSection: HTMLElement;
  private customTitleEl: HTMLElement;
  private hintEl: HTMLElement;
  private customBody: HTMLElement;
  private currentScene: SceneDefinition | null = null;
  private customControls = new Map<string, { def: CustomParamDef; sync: (val: number | string | boolean) => void }>();

  constructor(
    initial: SceneParams,
    onChange: (patch: Partial<SceneParams>) => void,
    onCustomChange: (key: string, value: number | string | boolean) => void,
    onResetAll: () => void,
    onStampParamKey?: (target: string, value: number) => void,
    onLoadGlb?: (file: File) => void,
    onRollDice?: () => void,
  ) {
    this.onChange = onChange;
    this.onCustomChange = onCustomChange;
    this.onResetAll = onResetAll;
    this.onStampParamKey = onStampParamKey;
    this.onRollDice = onRollDice;
    this.latestParams = initial;

    this.el = document.createElement('aside');
    this.el.className = 'drawer right glass-panel';
    this.el.innerHTML = `
      <div class="drawer-header">
        <span class="drawer-title">Parameters</span>
        <div style="display:flex;gap:4px">
          <button class="btn outline" style="padding:4px 7px;font-size:10px" data-role="auto-dice" title="Auto-Dice: smoothly morph scene parameters on abrupt musical hits">Auto-Dice ♪</button>
          <button class="btn outline" style="padding:4px 7px;font-size:10px" data-role="rand">Dice</button>
          <button class="btn outline" style="padding:4px 7px;font-size:10px" data-role="reset">Reset</button>
        </div>
      </div>
      <div class="drawer-body">
        <div class="scene-controls-card" data-role="custom-sec" style="display:none">
          <div class="scene-controls-head">
            <span class="drawer-title" style="font-size:10.5px" data-role="custom-title">Scene Controls</span>
            <span class="pill engine-three3d">Interactive</span>
          </div>
          <div class="interaction-hint" data-role="hint" style="display:none"></div>
          <div data-role="custom-body"></div>
        </div>
        <div class="param-section">
          <div class="param-label"><span>3D Camera Motion</span></div>
          <div class="seg-pills" data-role="camera-modes" style="margin-bottom:4px"></div>
        </div>
        <div class="param-section">
          <div class="param-label"><span>Surface Finish & 3D Models</span></div>
          <div class="seg-pills" data-role="finishes" style="margin-bottom:6px"></div>
          <button type="button" class="btn outline" style="width:100%;justify-content:center;font-size:10.5px;padding:5px 8px" data-role="glb-btn">Load .glb / .gltf 3D Model</button>
          <input type="file" accept=".glb,.gltf" style="display:none" data-role="glb-input" />
        </div>
        <div class="param-section">
          <div class="param-label"><span>Modular Art Deco Stage</span></div>
          <div class="custom-select-row" style="margin-bottom:6px">
            <div class="param-label" style="font-size:9.5px"><span>Frame</span></div>
            <div class="seg-pills" data-role="deco-frames"></div>
          </div>
          <div class="custom-select-row" style="margin-bottom:8px">
            <div class="param-label" style="font-size:9.5px"><span>Motif</span></div>
            <div class="seg-pills" data-role="deco-motifs"></div>
          </div>
          <div class="slider-row">
            <div class="param-label"><span>Deco Accent</span><span data-role="deco-accent-val">0.60</span></div>
            <input type="range" min="0" max="1" step="0.01" value="${initial.decoAccent ?? 0.6}" data-role="deco-accent" />
          </div>
          <div class="slider-row">
            <div class="param-label"><span>Line Weight</span><span data-role="deco-lw-val">1.25</span></div>
            <input type="range" min="0.5" max="3" step="0.05" value="${initial.decoLineWeight ?? 1.25}" data-role="deco-lw" />
          </div>
        </div>
        <div class="param-section">
          <div class="param-label"><span>Color Palette (24) & Live Chord</span></div>
          <div class="palette-grid" data-role="palettes"></div>
          <div class="custom-color-row">
            <label class="custom-color-chip"><input type="color" data-col="0" value="#0e0a05" /><span>BG</span></label>
            <label class="custom-color-chip"><input type="color" data-col="1" value="#eab308" /><span>Pri</span></label>
            <label class="custom-color-chip"><input type="color" data-col="2" value="#b45309" /><span>Sec</span></label>
            <label class="custom-color-chip"><input type="color" data-col="3" value="#fffbeb" /><span>Acc</span></label>
            <button class="btn outline" style="padding:4px 6px;font-size:9px" data-role="reset-colors" title="Revert to palette colors">Pal</button>
          </div>
        </div>
        <div class="param-section">
          <div class="param-label"><span>Audio Focus</span></div>
          <div class="focus-row" data-role="focus"></div>
        </div>
        <div class="param-section">
          <div class="param-label"><span>Master Look</span></div>
          <div data-role="sliders"></div>
        </div>
      </div>
    `;

    this.customSection = this.el.querySelector('[data-role="custom-sec"]')!;
    this.customTitleEl = this.el.querySelector('[data-role="custom-title"]')!;
    this.hintEl = this.el.querySelector('[data-role="hint"]')!;
    this.customBody = this.el.querySelector('[data-role="custom-body"]')!;

    const camRow = this.el.querySelector('[data-role="camera-modes"]')!;
    for (const cm of CAMERA_MODES) {
      const b = document.createElement('button');
      b.className = 'seg-pill';
      b.textContent = cm.label;
      b.addEventListener('click', () => {
        this.onChange({ cameraMotion: cm.id });
        this.cameraBtns.forEach((el, id) => el.classList.toggle('active', id === cm.id));
      });
      this.cameraBtns.set(cm.id, b);
      camRow.appendChild(b);
    }

    const finishRow = this.el.querySelector('[data-role="finishes"]')!;
    for (const sf of SURFACE_FINISHES) {
      const b = document.createElement('button');
      b.className = 'seg-pill';
      b.textContent = sf.label;
      b.addEventListener('click', () => {
        this.onChange({ surfaceFinish: sf.id });
        this.finishBtns.forEach((el, id) => el.classList.toggle('active', id === sf.id));
      });
      this.finishBtns.set(sf.id, b);
      finishRow.appendChild(b);
    }

    this.glbInput = this.el.querySelector('[data-role="glb-input"]')!;
    this.el.querySelector('[data-role="glb-btn"]')!.addEventListener('click', () => this.glbInput.click());
    this.glbInput.addEventListener('change', () => {
      const f = this.glbInput.files?.[0];
      if (f && onLoadGlb) onLoadGlb(f);
    });

    const decoFrameRow = this.el.querySelector('[data-role="deco-frames"]')!;
    for (const df of DECO_FRAMES) {
      const b = document.createElement('button');
      b.className = 'seg-pill';
      b.textContent = df.label;
      b.addEventListener('click', () => {
        this.onChange({ decoFrame: df.id });
        this.decoFrameBtns.forEach((el, id) => el.classList.toggle('active', id === df.id));
      });
      this.decoFrameBtns.set(df.id, b);
      decoFrameRow.appendChild(b);
    }

    const decoMotifRow = this.el.querySelector('[data-role="deco-motifs"]')!;
    for (const dm of DECO_MOTIFS) {
      const b = document.createElement('button');
      b.className = 'seg-pill';
      b.textContent = dm.label;
      b.addEventListener('click', () => {
        this.onChange({ decoMotif: dm.id });
        this.decoMotifBtns.forEach((el, id) => el.classList.toggle('active', id === dm.id));
      });
      this.decoMotifBtns.set(dm.id, b);
      decoMotifRow.appendChild(b);
    }

    const decoAccentInput = this.el.querySelector<HTMLInputElement>('[data-role="deco-accent"]')!;
    const decoAccentVal = this.el.querySelector<HTMLElement>('[data-role="deco-accent-val"]')!;
    decoAccentInput.addEventListener('input', () => {
      const v = parseFloat(decoAccentInput.value);
      decoAccentVal.textContent = v.toFixed(2);
      this.onChange({ decoAccent: v });
    });
    this.decoAccentSlider = { input: decoAccentInput, val: decoAccentVal };

    const decoLwInput = this.el.querySelector<HTMLInputElement>('[data-role="deco-lw"]')!;
    const decoLwVal = this.el.querySelector<HTMLElement>('[data-role="deco-lw-val"]')!;
    decoLwInput.addEventListener('input', () => {
      const v = parseFloat(decoLwInput.value);
      decoLwVal.textContent = v.toFixed(2);
      this.onChange({ decoLineWeight: v });
    });
    this.decoLineSlider = { input: decoLwInput, val: decoLwVal };

    this.colorPickers = [0, 1, 2, 3].map((idx) => {
      const inp = this.el.querySelector<HTMLInputElement>(`[data-col="${idx}"]`)!;
      inp.addEventListener('input', () => {
        const chord = this.colorPickers.map((c) => c.value) as [string, string, string, string];
        this.onChange({ customColors: chord });
      });
      return inp;
    });
    this.el.querySelector('[data-role="reset-colors"]')!.addEventListener('click', () => {
      this.onChange({ customColors: undefined });
    });

    const palGrid = this.el.querySelector('[data-role="palettes"]')!;
    for (const p of PALETTE_LIST) {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.title = p.name;
      btn.style.background = `linear-gradient(135deg, ${p.bg} 0%, ${p.primary} 45%, ${p.secondary} 75%, ${p.accent} 100%)`;
      btn.addEventListener('click', () => {
        this.onChange({ palette: p.id, customColors: undefined });
        this.paletteBtns.forEach((b, id) => b.classList.toggle('active', id === p.id));
      });
      this.paletteBtns.set(p.id, btn);
      palGrid.appendChild(btn);
    }

    const focusRow = this.el.querySelector('[data-role="focus"]')!;
    for (const f of FOCUS_OPTIONS) {
      const btn = document.createElement('button');
      btn.className = 'focus-btn';
      btn.textContent = f.label;
      btn.addEventListener('click', () => this.onChange({ audioFocus: f.id }));
      this.focusBtns.set(f.id, btn);
      focusRow.appendChild(btn);
    }

    const slidersWrap = this.el.querySelector('[data-role="sliders"]')!;
    (Object.keys(PARAM_RANGES) as Array<keyof NumericSceneParams>).forEach((key) => {
      const cfg = PARAM_RANGES[key];
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.innerHTML = `
        <div class="param-label"><span>${cfg.label}<button type="button" class="stamp-key-btn" title="Drop keyframe for ${cfg.label}">◆</button></span><span data-role="val">0</span></div>
        <input type="range" min="${cfg.min}" max="${cfg.max}" step="${cfg.step}" value="${initial[key]}" />
      `;
      const input = row.querySelector('input')!;
      const val = row.querySelector<HTMLElement>('[data-role="val"]')!;
      row.querySelector('.stamp-key-btn')!.addEventListener('click', () => {
        this.onStampParamKey?.(key, parseFloat(input.value));
      });
      input.addEventListener('input', () => {
        const num = parseFloat(input.value);
        val.textContent = key === 'hueShift' ? `${Math.round(num)}°` : num.toFixed(2);
        this.onChange({ [key]: num } as Partial<SceneParams>);
      });
      this.sliders.set(key, { input, val });
      slidersWrap.appendChild(row);
    });

    this.el.querySelector('[data-role="reset"]')!.addEventListener('click', () => {
      this.onResetAll();
    });
    this.autoDiceBtn = this.el.querySelector<HTMLButtonElement>('[data-role="auto-dice"]')!;
    this.autoDiceBtn.addEventListener('click', () => {
      this.onChange({ autoDice: !this.latestParams.autoDice });
    });
    this.diceBtn = this.el.querySelector<HTMLButtonElement>('[data-role="rand"]')!;
    this.diceBtn.addEventListener('click', () => {
      if (this.onRollDice) {
        this.onRollDice();
        return;
      }
      const p = PALETTE_LIST[Math.floor(Math.random() * PALETTE_LIST.length)].id;
      const customPatch: CustomParamValues = {};
      if (this.currentScene?.meta.customParams) {
        for (const def of this.currentScene.meta.customParams) {
          if (def.type === 'range') {
            const raw = def.min + Math.random() * (def.max - def.min);
            const snapped = Math.round(raw / def.step) * def.step;
            customPatch[def.key] = Math.max(def.min, Math.min(def.max, Number(snapped.toFixed(3))));
          } else if (def.type === 'toggle') {
            customPatch[def.key] = Math.random() > 0.35;
          } else if (def.type === 'select') {
            customPatch[def.key] = def.options[Math.floor(Math.random() * def.options.length)].value;
          }
        }
      }
      const useDeco = Math.random() > 0.35;
      const df = useDeco ? DECO_FRAMES[1 + Math.floor(Math.random() * (DECO_FRAMES.length - 1))].id : 'none';
      const dm = Math.random() > 0.55 ? DECO_MOTIFS[1 + Math.floor(Math.random() * (DECO_MOTIFS.length - 1))].id : 'none';
      const patch: Partial<SceneParams> = {
        palette: p,
        intensity: Number((0.78 + Math.random() * 0.62).toFixed(2)),
        speed: Number((0.65 + Math.random() * 0.95).toFixed(2)),
        complexity: Number((0.3 + Math.random() * 0.65).toFixed(2)),
        scale: Number((0.8 + Math.random() * 0.55).toFixed(2)),
        symmetry: Number(Math.random().toFixed(2)),
        reactivity: Number((0.8 + Math.random() * 0.7).toFixed(2)),
        bloom: Number((0.25 + Math.random() * 0.6).toFixed(2)),
        trail: Number((0.08 + Math.random() * 0.45).toFixed(2)),
        rotation: Number(((Math.random() - 0.5) * 1.4).toFixed(2)),
        hueShift: 0,
        decoFrame: df,
        decoMotif: dm,
        decoAccent: Number((0.45 + Math.random() * 0.4).toFixed(2)),
        decoLineWeight: Number((0.9 + Math.random() * 1.0).toFixed(2)),
        custom: customPatch,
      };
      this.onChange(patch);
    });

    this.sync(initial);
  }

  public setScene(scene: SceneDefinition, params: SceneParams): void {
    this.currentScene = scene;
    this.customControls.clear();
    this.customBody.innerHTML = '';

    const defs = scene.meta.customParams ?? [];
    if (defs.length === 0 && !scene.meta.interactionHint) {
      this.customSection.style.display = 'none';
      this.sync(params);
      return;
    }

    this.customSection.style.display = 'block';
    this.customTitleEl.textContent = `✦ ${scene.meta.name} Controls`;
    if (scene.meta.interactionHint) {
      this.hintEl.style.display = 'block';
      this.hintEl.textContent = scene.meta.interactionHint;
    } else {
      this.hintEl.style.display = 'none';
    }

    const customVals = params.custom ?? {};
    for (const def of defs) {
      const initialVal = customVals[def.key] ?? def.default;

      if (def.type === 'range') {
        const row = document.createElement('div');
        row.className = 'slider-row';
        row.innerHTML = `
          <div class="param-label"><span>${def.label}<button type="button" class="stamp-key-btn" title="Drop keyframe for ${def.label}">◆</button></span><span data-role="val"></span></div>
          <input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${initialVal}" />
        `;
        const input = row.querySelector('input')!;
        const valEl = row.querySelector<HTMLElement>('[data-role="val"]')!;
        row.querySelector('.stamp-key-btn')!.addEventListener('click', () => {
          this.onStampParamKey?.(`custom.${def.key}`, parseFloat(input.value));
        });
        const fmt = (n: number) => (def.step >= 1 ? String(Math.round(n)) : n.toFixed(2));
        valEl.textContent = fmt(Number(initialVal));
        input.addEventListener('input', () => {
          const num = parseFloat(input.value);
          valEl.textContent = fmt(num);
          this.onCustomChange(def.key, num);
        });
        this.customBody.appendChild(row);
        this.customControls.set(def.key, {
          def,
          sync: (v) => {
            const num = Number(v);
            if (document.activeElement !== input) input.value = String(num);
            valEl.textContent = fmt(num);
          },
        });
      } else if (def.type === 'select') {
        const row = document.createElement('div');
        row.className = 'custom-select-row';
        const lbl = document.createElement('div');
        lbl.className = 'param-label';
        lbl.textContent = def.label;
        const pills = document.createElement('div');
        pills.className = 'seg-pills';
        const btns = new Map<string, HTMLButtonElement>();
        for (const opt of def.options) {
          const b = document.createElement('button');
          b.className = `seg-pill ${String(initialVal) === opt.value ? 'active' : ''}`;
          b.textContent = opt.label;
          b.addEventListener('click', () => {
            this.onCustomChange(def.key, opt.value);
            btns.forEach((el, k) => el.classList.toggle('active', k === opt.value));
          });
          btns.set(opt.value, b);
          pills.appendChild(b);
        }
        row.append(lbl, pills);
        this.customBody.appendChild(row);
        this.customControls.set(def.key, {
          def,
          sync: (v) => btns.forEach((el, k) => el.classList.toggle('active', k === String(v))),
        });
      } else if (def.type === 'toggle') {
        const row = document.createElement('label');
        row.className = 'toggle-row';
        row.innerHTML = `<span>${def.label}</span><input type="checkbox" ${initialVal ? 'checked' : ''} /><span class="toggle-track"></span>`;
        const cb = row.querySelector('input')!;
        cb.addEventListener('change', () => this.onCustomChange(def.key, cb.checked));
        this.customBody.appendChild(row);
        this.customControls.set(def.key, {
          def,
          sync: (v) => { cb.checked = Boolean(v); },
        });
      }
    }

    this.sync(params);
  }

  public setRecording(on: boolean): void {
    this.el.classList.toggle('is-recording', on);
  }

  public pulseDiceIndicator(): void {
    if (!this.diceBtn) return;
    this.diceBtn.classList.add('active', 'primary');
    this.diceBtn.classList.remove('outline');
    if (this.dicePulseTimer !== null) window.clearTimeout(this.dicePulseTimer);
    this.dicePulseTimer = window.setTimeout(() => {
      this.diceBtn.classList.remove('active', 'primary');
      this.diceBtn.classList.add('outline');
      this.dicePulseTimer = null;
    }, 350);
  }

  public sync(params: SceneParams): void {
    this.latestParams = params;
    this.paletteBtns.forEach((btn, id) => btn.classList.toggle('active', id === params.palette && !params.customColors));
    this.focusBtns.forEach((btn, id) => btn.classList.toggle('active', id === params.audioFocus));
    const basePal = PALETTES[params.palette] ?? PALETTES['midnight-jazz'];
    const activeColors: [string, string, string, string] = params.customColors ?? [basePal.bg, basePal.primary, basePal.secondary, basePal.accent];
    this.colorPickers.forEach((inp, i) => {
      if (document.activeElement !== inp) inp.value = activeColors[i];
    });
    const df = params.decoFrame ?? 'none';
    const dm = params.decoMotif ?? 'none';
    const sf = params.surfaceFinish ?? 'studio';
    this.finishBtns.forEach((btn, id) => btn.classList.toggle('active', id === sf));
    const cm = params.cameraMotion ?? 'orbit';
    this.cameraBtns.forEach((btn, id) => btn.classList.toggle('active', id === cm));
    const ad = Boolean(params.autoDice);
    this.autoDiceBtn.classList.toggle('active', ad);
    this.autoDiceBtn.classList.toggle('primary', ad);
    this.autoDiceBtn.classList.toggle('outline', !ad);
    this.decoFrameBtns.forEach((btn, id) => btn.classList.toggle('active', id === df));
    this.decoMotifBtns.forEach((btn, id) => btn.classList.toggle('active', id === dm));
    const da = params.decoAccent ?? 0.6;
    if (document.activeElement !== this.decoAccentSlider.input) this.decoAccentSlider.input.value = String(da);
    this.decoAccentSlider.val.textContent = da.toFixed(2);
    const dlw = params.decoLineWeight ?? 1.25;
    if (document.activeElement !== this.decoLineSlider.input) this.decoLineSlider.input.value = String(dlw);
    this.decoLineSlider.val.textContent = dlw.toFixed(2);
    this.sliders.forEach(({ input, val }, key) => {
      const v = params[key];
      if (document.activeElement !== input) input.value = String(v);
      val.textContent = key === 'hueShift' ? `${Math.round(v)}°` : v.toFixed(2);
    });
    const customVals = params.custom ?? {};
    this.customControls.forEach(({ def, sync }, key) => {
      if (key in customVals) sync(customVals[key]);
      else sync(def.default);
    });
  }
}
