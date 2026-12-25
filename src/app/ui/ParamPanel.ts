import {
  DEFAULT_SCENE_PARAMS,
  PALETTE_LIST,
  PARAM_RANGES,
  type AudioFocus,
  type CustomParamDef,
  type CustomParamValues,
  type NumericSceneParams,
  type SceneDefinition,
  type SceneParams,
} from '../../lib';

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
  private sliders = new Map<keyof NumericSceneParams, { input: HTMLInputElement; val: HTMLElement }>();
  private paletteBtns = new Map<string, HTMLElement>();
  private focusBtns = new Map<AudioFocus, HTMLElement>();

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
  ) {
    this.onChange = onChange;
    this.onCustomChange = onCustomChange;
    this.onResetAll = onResetAll;

    this.el = document.createElement('aside');
    this.el.className = 'drawer right glass-panel';
    this.el.innerHTML = `
      <div class="drawer-header">
        <span class="drawer-title">Parameters</span>
        <div style="display:flex;gap:4px">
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
          <div class="param-label"><span>Color Palette (20)</span></div>
          <div class="palette-grid" data-role="palettes"></div>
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
        <div class="param-label"><span>${cfg.label}</span><span data-role="val">0</span></div>
        <input type="range" min="${cfg.min}" max="${cfg.max}" step="${cfg.step}" value="${initial[key]}" />
      `;
      const input = row.querySelector('input')!;
      const val = row.querySelector<HTMLElement>('[data-role="val"]')!;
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
    this.el.querySelector('[data-role="rand"]')!.addEventListener('click', () => {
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
          <div class="param-label"><span>${def.label}</span><span data-role="val"></span></div>
          <input type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${initialVal}" />
        `;
        const input = row.querySelector('input')!;
        const valEl = row.querySelector<HTMLElement>('[data-role="val"]')!;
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

  public sync(params: SceneParams): void {
    this.paletteBtns.forEach((btn, id) => btn.classList.toggle('active', id === params.palette));
    this.focusBtns.forEach((btn, id) => btn.classList.toggle('active', id === params.audioFocus));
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
